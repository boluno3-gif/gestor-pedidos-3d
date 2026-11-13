"""
Importa los gastos y las ventas de mi hoja de Numbers (hoja "Registro") a gestor-pedidos-3d.

Uso, con la API encendida (npm run dev dentro de api/):
    python -I scripts/importar_numbers.py "ruta/a/Los_3Deseos_Gastos_Ganancias.numbers"
(en Mac: python3 en vez de python)

Primero pregunta lo que la hoja no dice (cliente y producto de cada venta), enseña todo lo que
va a importar y pide confirmación. Solo usa lo que trae Python, sin instalar nada.
No guarda ningún dato mío en el proyecto: todo sale del archivo .numbers al ejecutarlo.

Cómo se pasa cada fila (decidido el 13/11/2026):
- Maquinaria -> inversión. Herramientas -> recambios y herramientas (gasto del mes).
- Electricidad -> luz, Envases y packaging -> embalaje, Software/Web -> software,
  Marketing y publicidad -> marketing, Envíos y Otros -> otros.
- Filamento -> compra de bobinas en el stock (1 kg por bobina, color "surtido"). Son de antes
  de la fecha de inicio del stock, así que cuentan como gasto pero no suman al stock.
- Ventas -> pedidos entregados, con cliente "en persona", color "sin indicar" y el material
  que pone la hoja "Precios" para ese producto.
"""
import datetime
import json
import os
import re
import struct
import sys
import urllib.error
import urllib.request
import zipfile

API = os.environ.get("API", "http://localhost:3000")  # se puede cambiar para hacer pruebas

RUBROS = {
    "Maquinaria": "inversion",
    "Herramientas": "recambios",
    "Electricidad": "luz",
    "Envases y packaging": "embalaje",
    "Software/Web": "software",
    "Marketing y publicidad": "marketing",
    "Envíos": "otros",
    "Otros": "otros",
}


# ---------- Leer el .numbers: es un zip con bloques "IWA" comprimidos con snappy ----------

def snappy(d):
    i = 0
    while d[i] >= 0x80:  # tamaño final (no hace falta)
        i += 1
    i += 1
    out = bytearray()
    while i < len(d):
        t = d[i]; i += 1; k = t & 3
        if k == 0:  # texto literal
            ln = t >> 2
            if ln >= 60:
                nb = ln - 59; ln = int.from_bytes(d[i:i + nb], "little"); i += nb
            ln += 1; out += d[i:i + ln]; i += ln
            continue
        if k == 1:  # copia de lo ya descomprimido
            ln = ((t >> 2) & 7) + 4; off = ((t >> 5) << 8) | d[i]; i += 1
        elif k == 2:
            ln = (t >> 2) + 1; off = int.from_bytes(d[i:i + 2], "little"); i += 2
        else:
            ln = (t >> 2) + 1; off = int.from_bytes(d[i:i + 4], "little"); i += 4
        for _ in range(ln):
            out.append(out[-off])
    return bytes(out)


def iwa(d):
    i, out = 0, b""
    while i < len(d):
        ln = int.from_bytes(d[i + 1:i + 4], "little"); out += snappy(d[i + 4:i + 4 + ln]); i += 4 + ln
    return out


def varint(d, i):
    n = s = 0
    while True:
        b = d[i]; i += 1; n |= (b & 0x7F) << s; s += 7
        if b < 0x80:
            return n, i


def campos(d):  # campos de un mensaje protobuf: [(número, valor)]
    i, out = 0, []
    while i < len(d):
        k, i = varint(d, i); f, t = k >> 3, k & 7
        if t == 0: v, i = varint(d, i)
        elif t == 1: v = d[i:i + 8]; i += 8
        elif t == 5: v = d[i:i + 4]; i += 4
        elif t == 2: ln, i = varint(d, i); v = d[i:i + ln]; i += ln
        else: raise ValueError(t)
        out.append((f, v))
    return out


def mensajes(d):
    i = 0
    while i < len(d):
        ln, i = varint(d, i); info = campos(d[i:i + ln]); i += ln
        for f, mi in info:
            if f != 2:
                continue
            m = dict((a, b) for a, b in campos(mi) if a in (1, 3))
            yield m.get(1), d[i:i + m[3]]; i += m[3]


def dec128(b):  # número decimal de 128 bits
    exp = (((b[15] & 0x7F) << 7) | (b[14] >> 1)) - 0x1820
    man = b[14] & 1
    for j in range(13, -1, -1):
        man = man * 256 + b[j]
    return (-1 if b[15] & 0x80 else 1) * man * 10.0 ** exp


def leer_tablas(ruta):
    """Devuelve una lista de tablas; cada tabla es {fila: {columna: valor}} (fila 1 = la primera)."""
    z = zipfile.ZipFile(ruta)
    tablas = []
    for tile in sorted(n for n in z.namelist() if "/Tile-" in n):
        num = int(re.search(r"(\d+)", tile.split("Tile-")[1]).group(1))
        lista = f"Index/Tables/DataList-{num + 1}.iwa"  # los textos de la tabla
        textos = {}
        if lista in z.namelist():
            for _, p in mensajes(iwa(z.read(lista))):
                for f, e in campos(p):
                    c = dict(campos(e)) if f == 3 else {}
                    if 3 in c:
                        textos[c[1]] = c[3].decode("utf-8", "ignore")
        filas = {}
        for _, p in mensajes(iwa(z.read(tile))):
            for f, fila in campos(p):
                if f != 5:
                    continue
                r = dict(campos(fila))
                buf, offs, ancho = r.get(6, b""), r.get(7, b""), r.get(8, 0)
                celdas = {}
                for col in range(min(len(offs) // 2, 26)):
                    o = struct.unpack_from("<H", offs, col * 2)[0]
                    if o == 0xFFFF:
                        continue
                    if ancho:
                        o *= 4
                    flags = struct.unpack_from("<I", buf, o + 8)[0]; q = o + 12; val = None
                    if flags & 1: val = dec128(buf[q:q + 16]); q += 16
                    if flags & 2: val = struct.unpack_from("<d", buf, q)[0]; q += 8
                    if flags & 4:  # fecha: segundos desde el 1/1/2001
                        segundos = struct.unpack_from("<d", buf, q)[0]; q += 8
                        val = (datetime.datetime(2001, 1, 1) + datetime.timedelta(seconds=segundos)).strftime("%Y-%m-%d")
                    if flags & 8: val = textos.get(struct.unpack_from("<I", buf, q)[0]); q += 4
                    if isinstance(val, str):
                        val = val.strip()
                    if val not in (None, ""):
                        celdas[chr(65 + col)] = val
                if celdas:
                    filas[r.get(1, 0) + 1] = celdas
        if filas:
            tablas.append(filas)
    return tablas


def buscar_tabla(tablas, fila, columna, texto):
    for t in tablas:
        if t.get(fila, {}).get(columna) == texto:
            return t
    sys.exit(f'No encuentro la tabla con "{texto}" en la fila {fila}. ¿Es la hoja correcta?')


# ---------- Hablar con la API ----------

def api(metodo, ruta, datos=None):
    cuerpo = json.dumps(datos).encode() if datos is not None else None
    peticion = urllib.request.Request(API + ruta, data=cuerpo, method=metodo, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(peticion) as respuesta:
            texto = respuesta.read().decode()
            return json.loads(texto) if texto else None
    except urllib.error.HTTPError as e:
        sys.exit(f"La API ha dado un error en {metodo} {ruta}: {e.read().decode()}\nDatos: {datos}")
    except urllib.error.URLError:
        sys.exit(f"No puedo conectar con la API en {API}. ¿Está encendida (npm run dev en api/)?")


# ---------- Ayudas ----------

def cent(euros):
    return round(euros * 100)


def euros(centimos):
    return f"{centimos / 100:.2f} €".replace(".", ",")


def palabras(texto):
    return set(re.findall(r"[a-z0-9,]+", texto.lower()))


def elegir(pregunta, opciones, sugerida):
    """Muestra una lista numerada y devuelve la opción elegida (Enter = la sugerida)."""
    for n, (_, texto) in enumerate(opciones, 1):
        print(f"     {n}. {texto}")
    pista = f" [Enter = {sugerida + 1}]" if sugerida is not None else ""
    while True:
        r = input(f"   {pregunta}{pista}: ").strip()
        if not r and sugerida is not None:
            return opciones[sugerida][0]
        if r.isdigit() and 1 <= int(r) <= len(opciones):
            return opciones[int(r) - 1][0]
        print("   Escribe el número de la lista.")


# ---------- Programa ----------

def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    api("GET", "/salud")
    tablas = leer_tablas(sys.argv[1])
    registro = buscar_tabla(tablas, 1, "C", "Rubro")
    precios = buscar_tabla(tablas, 2, "B", "Producto")

    materiales = api("GET", "/materiales")
    productos = api("GET", "/productos?activo=1")
    clientes = {c["nombre"].lower(): c["id"] for c in api("GET", "/clientes")}
    # Material de cada producto según la hoja "Precios"
    material_de = {f["B"].lower(): f.get("C") for n, f in precios.items() if n > 2 and "B" in f and "C" in f}

    def material_por_nombre(*textos):
        for m in materiales:
            if any(t and m["nombre"].lower() in t.lower() for t in textos):
                return m
        return None

    gastos, compras, ventas = [], [], []
    for n in sorted(registro):
        f = registro[n]
        if n == 1 or f.get("B") not in ("Gasto", "Ingreso"):
            continue
        concepto = f.get("E", f.get("C", "Sin concepto"))
        if f["B"] == "Gasto":
            extras = ", ".join(x for x in (f.get("K"), f.get("N")) if x)
            if f.get("C") == "Filamento":
                material = material_por_nombre(f.get("D"), concepto)
                if not material:
                    print(f'\nNo sé qué material es "{concepto}" (fila {n}):')
                    material = elegir("Material", [(m, m["nombre"]) for m in materiales], None)
                bobinas = f.get("F") or 1
                compras.append({
                    "tipo": "compra", "fecha": f["A"], "material_id": material["id"], "color": "surtido",
                    "gramos": round(bobinas * 1000), "precio_cent": cent(f["I"]),
                    "nota": f"{concepto} ({extras})" if extras else concepto,
                })
            else:
                categoria = RUBROS.get(f.get("C"))
                if not categoria:
                    print(f'Aviso: rubro desconocido "{f.get("C")}" en la fila {n}; va a "otros".')
                    categoria = "otros"
                gastos.append({
                    "fecha": f["A"], "categoria": categoria,
                    "concepto": f"{concepto} ({extras})" if extras else concepto, "importe_cent": cent(f["I"]),
                })
        else:
            ventas.append(f)

    # Lo que la hoja no dice de cada venta: el cliente y qué producto del catálogo es
    pedidos = []
    if ventas:
        print(f"\nHay {len(ventas)} ventas. Para cada una te pregunto el producto y el cliente.")
    for f in ventas:
        cantidad = round(f.get("F") or 1)
        detalle = ", ".join(x for x in (f.get("K"), f.get("M"), f.get("N")) if x)
        print(f'\n-- Venta del {f["A"]}: "{f.get("E")}", {cantidad} × {euros(cent(f["G"]))}' + (f" ({detalle})" if detalle else ""))
        coincidencias = [len(palabras(p["nombre"]) & palabras(f.get("E", ""))) for p in productos]
        sugerida = coincidencias.index(max(coincidencias)) if max(coincidencias, default=0) > 0 else None
        producto = elegir("Producto", [(p, p["nombre"]) for p in productos], sugerida)
        material = material_por_nombre(material_de.get(producto["nombre"].lower()))
        if not material:
            material = elegir("Material", [(m, m["nombre"]) for m in materiales], None)
        nombre = ""
        while not nombre:
            nombre = input("   Nombre del cliente: ").strip()
        pedidos.append({
            "cliente": nombre,
            "datos": {
                "fecha": f["A"], "envio_cent": 0, "notas": f.get("N"),
                "lineas": [{"producto_id": producto["id"], "material_id": material["id"], "color": "sin indicar",
                            "cantidad": cantidad, "precio_unidad_cent": cent(f["G"])}],
            },
            "texto": f'{f["A"]}  {nombre}: {cantidad} × {producto["nombre"]} ({material["nombre"]})  {euros(cantidad * cent(f["G"]))}',
        })

    # Resumen antes de importar
    print("\n================ LO QUE SE VA A IMPORTAR ================")
    por_categoria = {}
    for g in gastos:
        por_categoria[g["categoria"]] = por_categoria.get(g["categoria"], 0) + g["importe_cent"]
    print(f"\nGastos: {len(gastos)}")
    for c, total in sorted(por_categoria.items()):
        print(f"   {c:<12} {euros(total):>12}")
    print(f"\nBobinas (solo gasto, no stock): {len(compras)}, {euros(sum(c['precio_cent'] for c in compras))}")
    for c in compras:
        print(f"   {c['fecha']}  {c['gramos']} g  {euros(c['precio_cent'])}  {c['nota']}")
    print(f"\nVentas como pedidos entregados: {len(pedidos)}")
    for p in pedidos:
        print(f"   {p['texto']}")

    if api("GET", "/gastos") or api("GET", "/stock/movimientos"):
        print("\n¡OJO! La app ya tiene gastos o bobinas apuntados. Si ya importaste la hoja, se duplicarán.")
    if input("\n¿Importar todo esto? (s/n): ").strip().lower() != "s":
        sys.exit("No se ha importado nada.")

    for g in gastos:
        api("POST", "/gastos", g)
    for c in compras:
        api("POST", "/stock/movimientos", c)
    for p in pedidos:
        clave = p["cliente"].lower()
        if clave not in clientes:  # si ya existe un cliente con ese nombre, se reutiliza
            clientes[clave] = api("POST", "/clientes", {"nombre": p["cliente"], "origen": "persona"})["id"]
        pedido = api("POST", "/pedidos", {**p["datos"], "cliente_id": clientes[clave]})
        api("PATCH", f"/pedidos/{pedido['id']}/estado", {"estado": "entregado"})

    print(f"\nHecho: {len(gastos)} gastos, {len(compras)} bobinas y {len(pedidos)} pedidos importados.")
    print("Revisa en la web: Gastos, Filamento y el Resumen de agosto, septiembre y octubre.")


if __name__ == "__main__":
    main()

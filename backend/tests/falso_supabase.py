"""Un PostgREST mínimo en memoria para probar Supabase sin red.

Entiende lo que usan los adaptadores: filtros `eq`, `gt` y `lt`, `select`,
`order`, `limit`, `offset` y `Prefer: return=representation`.
"""

import copy
import json
from datetime import datetime

import httpx

CLAVE = "clave-secreta"
URL = "https://falso.supabase.co"
CONTROL = {"select", "order", "limit", "offset"}


def _cumple(valor, condicion: str) -> bool:
    op, _, esperado = condicion.partition(".")
    if op == "eq":
        return str(valor) == esperado
    a, b = datetime.fromisoformat(str(valor)), datetime.fromisoformat(esperado)
    return a > b if op == "gt" else a < b


class SupabaseFalso:
    def __init__(self) -> None:
        self.tablas: dict[str, list[dict]] = {"sesiones": [], "eventos": []}
        self.peticiones: list[httpx.Request] = []

    def cliente(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(transport=httpx.MockTransport(self._atender))

    def cliente_sync(self) -> httpx.Client:
        return httpx.Client(transport=httpx.MockTransport(self._atender))

    def _filtradas(self, tabla: str, params: dict) -> list[dict]:
        filas = self.tablas[tabla]
        for campo, condicion in params.items():
            if campo not in CONTROL:
                filas = [f for f in filas if _cumple(f.get(campo), condicion)]
        return filas

    def _atender(self, request: httpx.Request) -> httpx.Response:
        self.peticiones.append(request)
        if request.headers.get("apikey") != CLAVE:
            return httpx.Response(401)
        tabla = request.url.path.rsplit("/", 1)[-1]
        params = dict(request.url.params)

        if request.method == "GET":
            filas = sorted(self._filtradas(tabla, params), key=lambda f: f.get("id", 0))
            inicio = int(params.get("offset", 0))
            filas = filas[inicio : inicio + int(params.get("limit", 10**6))]
            if params.get("select", "*") != "*":
                columnas = params["select"].split(",")
                filas = [{c: f[c] for c in columnas} for f in filas]
            return httpx.Response(200, json=copy.deepcopy(filas))

        if request.method == "POST":
            fila = json.loads(request.content)
            if tabla == "sesiones":
                for otra in self.tablas["sesiones"]:
                    codigo = fila.get("codigo_retorno")
                    if otra["id"] == fila["id"] or (
                        codigo and otra["codigo_retorno"] == codigo
                    ):
                        return httpx.Response(409)
            else:
                fila["id"] = len(self.tablas[tabla]) + 1
            self.tablas[tabla].append(fila)
            return httpx.Response(201)

        if request.method == "PATCH":
            cambios = json.loads(request.content)
            filas = self._filtradas(tabla, params)
            for fila in filas:
                fila.update(cambios)
            return httpx.Response(200, json=copy.deepcopy(filas))

        if request.method == "DELETE":
            quitar = self._filtradas(tabla, params)
            self.tablas[tabla] = [f for f in self.tablas[tabla] if f not in quitar]
            return httpx.Response(204)
        return httpx.Response(405)

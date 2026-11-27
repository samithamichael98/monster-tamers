import httpx
from fastapi import FastAPI, Request
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI(
    title="Myth.exe API Gateway",
    description="Single entry point for Myth.exe microservices",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

SERVICE_URLS = {
    "users": "http://user-service:8001",
    "monsters": "http://monster-service:8002",
    "teams": "http://team-service:8003",
    "encounters": "http://encounter-service:8004",
}

HOP_BY_HOP_HEADERS = {
    "host",
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailers",
    "transfer-encoding",
    "upgrade",
}


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "api-gateway",
    }


async def forward_request(
    service: str,
    path: str,
    request: Request,
):
    target_url = SERVICE_URLS[service]

    if path:
        target_url += f"/{path}"

    if request.url.query:
        target_url += f"?{request.url.query}"

    headers = {
        key: value
        for key, value in request.headers.items()
        if key.lower() not in HOP_BY_HOP_HEADERS
    }

    body = await request.body()

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            upstream_response = await client.request(
                method=request.method,
                url=target_url,
                headers=headers,
                content=body,
            )

        response_headers = {
            key: value
            for key, value in upstream_response.headers.items()
            if key.lower() not in HOP_BY_HOP_HEADERS
            and key.lower() not in {
                "content-length",
                 "date",
                 "server",
            }
}

        return Response(
            content=upstream_response.content,
            status_code=upstream_response.status_code,
            headers=response_headers,
        )

    except httpx.RequestError:
        return Response(
            content=f'{{"detail":"{service.capitalize()} service unavailable"}}',
            status_code=502,
            media_type="application/json",
        )


@app.api_route(
    "/api/users",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def users_root(request: Request):
    return await forward_request("users", "", request)


@app.api_route(
    "/api/users/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def users_proxy(path: str, request: Request):
    return await forward_request("users", path, request)


@app.api_route(
    "/api/monsters",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def monsters_root(request: Request):
    return await forward_request("monsters", "monsters", request)

@app.api_route(
    "/api/monsters/players/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def monsters_players_proxy(path: str, request: Request):
    return await forward_request("monsters", f"players/{path}", request)

@app.api_route(
    "/api/monsters/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def monsters_proxy(path: str, request: Request):
    return await forward_request("monsters", f"monsters/{path}", request)

@app.api_route(
    "/api/teams",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def teams_root(request: Request):
    return await forward_request("teams", "", request)


@app.api_route(
    "/api/teams/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def teams_proxy(path: str, request: Request):
    return await forward_request("teams", path, request)

@app.api_route(
    "/api/players/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def player_encounters_proxy(path: str, request: Request):
    return await forward_request("encounters", f"players/{path}", request)


@app.api_route(
    "/api/encounters",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def encounters_root(request: Request):
    return await forward_request("encounters", "encounters", request)


@app.api_route(
    "/api/encounters/players/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def encounters_players_proxy(path: str, request: Request):
    return await forward_request("encounters", f"players/{path}", request)


@app.api_route(
    "/api/encounters/{path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def encounters_proxy(path: str, request: Request):
    return await forward_request("encounters", f"encounters/{path}", request)
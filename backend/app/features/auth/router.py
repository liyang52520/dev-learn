"""登录接口与首次初始化。"""

from __future__ import annotations

from fastapi import APIRouter, Request, Response
from pydantic import Field

from app.core.config import settings
from app.core.pagination import ApiModel
from app.core.security import check_origin, verify_token
from app.features.auth import service
from app.features.chat import repository as chat_repo

router = APIRouter(prefix="/api/admin/auth", tags=["auth"])


class PasswordRequest(ApiModel):
    password: str = Field(min_length=1, max_length=200)


class AuthState(ApiModel):
    authenticated: bool
    needs_setup: bool = False
    ai_button_visible: bool = False


def _build_state(authenticated: bool, needs_setup: bool = False) -> AuthState:
    return AuthState(
        authenticated=authenticated,
        needs_setup=needs_setup,
        ai_button_visible=chat_repo.ai_button_visible(),
    )


@router.post("/login", response_model=AuthState)
def login(payload: PasswordRequest, request: Request, response: Response) -> AuthState:
    check_origin(request)
    host = request.client.host if request.client else ""
    service.login(response, payload.password, host)
    response.headers["Cache-Control"] = "no-store"
    return _build_state(True)


@router.post("/setup", response_model=AuthState)
def setup(payload: PasswordRequest, request: Request, response: Response) -> AuthState:
    check_origin(request)
    service.setup(response, payload.password)
    response.headers["Cache-Control"] = "no-store"
    return _build_state(True)


@router.post("/logout", response_model=AuthState)
def logout(response: Response) -> AuthState:
    service.logout(response)
    return _build_state(False)


@router.get("/me", response_model=AuthState)
def me(request: Request) -> AuthState:
    return _build_state(
        authenticated=verify_token(request.cookies.get(settings.cookie_name)),
        needs_setup=service.needs_setup(),
    )

from django.contrib import admin
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from users.views import LoginView, MeView, AdminOnlyView, CrearRecepcionistaView, CrearGerenteView
from restaurantes.views import RestauranteListCreateView

# Swagger / OpenAPI
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from restaurantes.views import RestauranteListCreateView, MesasPorRestauranteView

from reservas.views import (
    ReservaCreateView, MisReservasView, CancelarReservaView,
    ReservasDelDiaView, ConfirmarReservaView, LiberarNoShowView,
    MesasDisponiblesView, ReservasDeMiRestauranteView
    
)

from users.views import AsignarRestauranteAGerenteView
from users.views import RegisterClienteView

urlpatterns = [
    path("admin/", admin.site.urls),

    # Auth
    path("api/v1/auth/login/", LoginView.as_view(), name="token_obtain_pair"),
    path("api/v1/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    # Perfil propio
    path("api/v1/me/", MeView.as_view(), name="me"),

    # Test de permisos (solo admin)
    path("api/v1/_test/admin-only/", AdminOnlyView.as_view()),

    # Restaurantes
    path("api/v1/restaurantes/", RestauranteListCreateView.as_view()),

    # --- Swagger / OpenAPI ---
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    
    path("api/v1/restaurantes/<int:restaurante_id>/mesas/", MesasPorRestauranteView.as_view()),
    
    path("api/v1/reservas/", ReservaCreateView.as_view()),
    path("api/v1/reservas/mias/", MisReservasView.as_view()),
    
    path("api/v1/reservas/<int:reserva_id>/cancelar/", CancelarReservaView.as_view()),
    path("api/v1/reservas/dia/", ReservasDelDiaView.as_view()),
    path("api/v1/reservas/<int:reserva_id>/confirmar/", ConfirmarReservaView.as_view()),
    path("api/v1/reservas/<int:reserva_id>/liberar/", LiberarNoShowView.as_view()),
    path("api/v1/restaurantes/<int:restaurante_id>/mesas-disponibles/", MesasDisponiblesView.as_view()),
    path("api/v1/recepcion/reservas/", ReservasDeMiRestauranteView.as_view()),
    path("api/v1/usuarios/recepcionistas/", CrearRecepcionistaView.as_view()),
    path("api/v1/usuarios/gerentes/", CrearGerenteView.as_view()),
     path(
        "api/v1/usuarios/gerentes/<int:gerente_id>/asignar_restaurante/",
        AsignarRestauranteAGerenteView.as_view(),
        name="usuarios-asignar-restaurante-gerente",
    ),
    path("api/v1/auth/register/", RegisterClienteView.as_view(), name="auth-register"),
]
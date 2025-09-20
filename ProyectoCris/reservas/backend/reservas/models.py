
from django.db import models
from django.conf import settings
from restaurantes.models import Restaurante, Mesa


class EstadoReserva(models.TextChoices):
    PENDIENTE = "PENDIENTE", "Pendiente"
    CONFIRMADA = "CONFIRMADA", "Confirmada"
    CANCELADA_CLIENTE = "CANCELADA_CLIENTE", "CanceladaCliente"
    LIBERADA_NOSHOW = "LIBERADA_NOSHOW", "LiberadaNoShow"
    FINALIZADA = "FINALIZADA", "Finalizada"


class Reserva(models.Model):
    restaurante = models.ForeignKey(
        Restaurante, on_delete=models.CASCADE, related_name="reservas"
    )
    mesa = models.ForeignKey(
        Mesa, on_delete=models.CASCADE, related_name="reservas"
    )
    cliente = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="mis_reservas"
    )
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    estado = models.CharField(
        max_length=20, choices=EstadoReserva.choices, default=EstadoReserva.PENDIENTE
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-start_time"]

    def __str__(self) -> str:
        return f"{self.mesa} @ {self.start_time:%Y-%m-%d %H:%M} ({self.estado})"

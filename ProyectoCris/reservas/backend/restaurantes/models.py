from django.db import models


class Restaurante(models.Model):
    nombre = models.CharField(max_length=120, unique=True)
    direccion = models.CharField(max_length=255, blank=True)
    telefono = models.CharField(max_length=30, blank=True)
    horario_texto = models.CharField(max_length=255, blank=True)
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return self.nombre


class Mesa(models.Model):
    restaurante = models.ForeignKey(
        Restaurante, on_delete=models.CASCADE, related_name="mesas"
    )
    numero = models.CharField(max_length=10)
    capacidad = models.PositiveIntegerField(default=2)
    activa = models.BooleanField(default=True)

    class Meta:
        unique_together = ("restaurante", "numero")
        ordering = ["restaurante__nombre", "numero"]

    def __str__(self) -> str:
        return f"{self.restaurante.nombre} - Mesa {self.numero}"
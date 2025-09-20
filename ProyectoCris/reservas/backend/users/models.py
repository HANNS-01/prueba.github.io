from django.contrib.auth.models import AbstractUser
from django.db import models


class Roles(models.TextChoices):
    ADMIN = "ADMIN", "AdminGeneral"
    GERENTE = "GERENTE", "Gerente"
    RECEPCIONISTA = "RECEPCIONISTA", "Recepcionista"
    CLIENTE = "CLIENTE", "Cliente"


class User(AbstractUser):
    # username, first_name, last_name, email, password ya vienen de AbstractUser
    role = models.CharField(
        max_length=20,
        choices=Roles.choices,
        default=Roles.CLIENTE,
        help_text="Rol del usuario en el sistema",
    )
    cedula = models.CharField("Número de identificación", max_length=20, unique=True, null=True, blank=True, db_index=True)
    restaurante = models.ForeignKey(
    "restaurantes.Restaurante",
    null=True, blank=True,
    on_delete=models.SET_NULL,
    related_name="personal",
    )

    def __str__(self):
        return f"{self.username} ({self.role})"


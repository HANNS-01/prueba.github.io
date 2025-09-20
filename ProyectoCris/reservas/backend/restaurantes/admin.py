from django.contrib import admin
from .models import Restaurante, Mesa


@admin.register(Restaurante)
class RestauranteAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "activo", "telefono")
    search_fields = ("nombre", "direccion", "telefono")
    list_filter = ("activo",)
    ordering = ("nombre",)


@admin.register(Mesa)
class MesaAdmin(admin.ModelAdmin):
    list_display = ("id", "restaurante", "numero", "capacidad", "activa")
    list_filter = ("restaurante", "activa")
    search_fields = ("numero",)
    ordering = ("restaurante", "numero")
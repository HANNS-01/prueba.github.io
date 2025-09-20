from rest_framework import serializers
from .models import Restaurante, Mesa


class RestauranteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Restaurante
        fields = ("id", "nombre", "direccion", "telefono", "horario_texto", "activo")


class MesaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mesa
        fields = ("id", "restaurante", "numero", "capacidad", "activa")
        

class MesaCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mesa
        fields = ("numero", "capacidad", "activa")  # el restaurante lo pondremos en la vista (por path)

    def validate_capacidad(self, value):
        if value <= 0:
            raise serializers.ValidationError("Debe ser mayor que 0.")
        return value

    def validate_numero(self, value):
        if not str(value).strip():
            raise serializers.ValidationError("Número de mesa requerido.")
        return value        
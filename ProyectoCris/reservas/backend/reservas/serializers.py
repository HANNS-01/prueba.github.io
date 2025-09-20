from rest_framework import serializers
from django.db.models import Q

from .models import Reserva, EstadoReserva
from restaurantes.models import Restaurante, Mesa


class ReservaSerializer(serializers.ModelSerializer):
    restaurante_nombre = serializers.CharField(source="restaurante.nombre", read_only=True)
    mesa_numero = serializers.CharField(source="mesa.numero", read_only=True)

    class Meta:
        model = Reserva
        fields = (
            "id",
            "restaurante",
            "restaurante_nombre",
            "mesa",
            "mesa_numero",
            "cliente",
            "start_time",
            "end_time",
            "estado",
            "created_at",
        )
        read_only_fields = ("cliente", "estado", "created_at")


class ReservaCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Reserva
        fields = ("restaurante", "mesa", "start_time", "end_time")

    def validate(self, data):
        restaurante: Restaurante = data["restaurante"]
        mesa: Mesa = data["mesa"]

        # 1) Mesa debe pertenecer al restaurante
        if mesa.restaurante_id != restaurante.id:
            raise serializers.ValidationError("La mesa no pertenece al restaurante indicado.")

        # 2) Rango de tiempo válido
        if data["start_time"] >= data["end_time"]:
            raise serializers.ValidationError("start_time debe ser menor que end_time.")

        # 3) Sin solape con reservas activas (Pendiente/Confirmada)
        solape = Reserva.objects.filter(
            mesa=mesa,
            estado__in=[EstadoReserva.PENDIENTE, EstadoReserva.CONFIRMADA],
            start_time__lt=data["end_time"],
            end_time__gt=data["start_time"],
        ).exists()
        if solape:
            raise serializers.ValidationError("La mesa ya está reservada en ese rango.")

        return data

    def create(self, validated_data):
        # el cliente es el usuario autenticado
        user = self.context["request"].user
        return Reserva.objects.create(cliente=user, estado=EstadoReserva.PENDIENTE, **validated_data)
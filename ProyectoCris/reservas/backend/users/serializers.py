from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User, Roles
from restaurantes.models import Restaurante
from django.contrib.auth import get_user_model
from rest_framework import serializers

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    # Agrega datos útiles al token/respuesta
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["username"] = user.username
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = {
            "id": self.user.id,
            "username": self.user.username,
            "email": self.user.email,
            "role": self.user.role,
        }
        return data

class MeSerializer(serializers.ModelSerializer):
    # Accede a instance.restaurante_id automáticamente (sin source)
    restaurante_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = get_user_model()
        fields = ("id", "username", "email", "first_name", "last_name", "role", "restaurante_id")
        


class RecepcionistaCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ("username", "email", "password")

    def create(self, validated_data):
        # Quién está creando
        request = self.context["request"]
        rol = getattr(request.user, "role", None)

        # Determinar restaurante destino
        if rol == Roles.GERENTE:
            rest = request.user.restaurante
            if not rest:
                raise serializers.ValidationError("El gerente no tiene restaurante asignado.")
        elif rol == Roles.ADMIN:
            rest_id = request.data.get("restaurante_id")
            if not rest_id:
                raise serializers.ValidationError({"restaurante_id": "Requerido para ADMIN."})
            try:
                rest = Restaurante.objects.get(pk=rest_id)
            except Restaurante.DoesNotExist:
                raise serializers.ValidationError({"restaurante_id": "Restaurante no existe."})
        else:
            raise serializers.ValidationError("No autorizado.")

        # Crear usuario recepcionista
        user = User.objects.create(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            role=Roles.RECEPCIONISTA,
            restaurante=rest,
            is_staff=True,
            is_superuser=False,
        )
        user.set_password(validated_data["password"])
        user.save()
        return user   
    

# Crear Gerente solo ADMIN
class GerenteCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    restaurante_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = User
        fields = ("username", "email", "password", "restaurante_id")

    def create(self, validated_data):
        request = self.context["request"]
        rol = getattr(request.user, "role", None)
        if rol != Roles.ADMIN:
            raise serializers.ValidationError("Solo ADMIN puede crear gerentes.")

        rest_id = validated_data.pop("restaurante_id")
        try:
            rest = Restaurante.objects.get(pk=rest_id)
        except Restaurante.DoesNotExist:
            raise serializers.ValidationError({"restaurante_id": "Restaurante no existe."})

        user = User.objects.create(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            role=Roles.GERENTE,
            restaurante=rest,
            is_staff=True,
            is_superuser=False,
        )
        user.set_password(validated_data["password"])
        user.save()
        return user         
    
    
class ClienteRegisterSerializer(serializers.ModelSerializer):
    # campos del registro
    password = serializers.CharField(write_only=True, min_length=8)
    cedula   = serializers.CharField(write_only=True, min_length=6, max_length=20)

    class Meta:
        model = get_user_model()
        fields = ("username", "email", "password", "first_name", "last_name", "cedula")

    def validate_username(self, value):
        User = get_user_model()
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Ese username ya está en uso.")
        return value

    def validate_email(self, value):
        if value:
            User = get_user_model()
            if User.objects.filter(email=value).exists():
                raise serializers.ValidationError("Ese email ya está registrado.")
        return value

    def validate_cedula(self, value):
        # validación simple (solo dígitos o dígitos con letras permitidas si tu caso lo requiere)
        # aquí exigimos solo dígitos para simplificar
        if not value.isdigit():
            raise serializers.ValidationError("La cédula debe contener solo números.")
        User = get_user_model()
        if User.objects.filter(cedula=value).exists():
            raise serializers.ValidationError("Esa cédula ya está registrada.")
        return value

    def create(self, validated_data):
        User = get_user_model()
        user = User(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
            role=Roles.CLIENTE,
            cedula=validated_data["cedula"],
        )
        # ningún restaurante para clientes
        if hasattr(user, "restaurante_id"):
            user.restaurante_id = None

        user.set_password(validated_data["password"])
        user.save()
        return user
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status

from .models import Restaurante, Mesa
from .serializers import RestauranteSerializer, MesaSerializer, MesaCreateSerializer
from users.models import Roles

from django.shortcuts import get_object_or_404
from .serializers import RestauranteSerializer, MesaSerializer
from django.db import IntegrityError

class RestauranteListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        # Lista solo restaurantes activos
        qs = Restaurante.objects.filter(activo=True).order_by("nombre")
        data = RestauranteSerializer(qs, many=True).data
        return Response(data, status=status.HTTP_200_OK)

    def post(self, request):
        # Solo ADMIN puede crear restaurantes
        if getattr(request.user, "role", None) != Roles.ADMIN:
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        serializer = RestauranteSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
class MesasPorRestauranteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, restaurante_id: int):
        # Listar mesas del restaurante (cualquiera autenticado)
        try:
            Restaurante.objects.get(pk=restaurante_id)
        except Restaurante.DoesNotExist:
            return Response({"detail": "Restaurante no existe."}, status=status.HTTP_404_NOT_FOUND)

        qs = Mesa.objects.filter(restaurante_id=restaurante_id, activa=True).order_by("numero")
        data = MesaSerializer(qs, many=True).data
        return Response(data, status=status.HTTP_200_OK)

    def post(self, request, restaurante_id: int):
        """
        Crear mesa en el restaurante dado por URL.
        Permisos:
          - ADMIN: puede crear en cualquier restaurante.
          - GERENTE: solo en su restaurante asignado.
        Body: { "numero": "A1", "capacidad": 4, "activa": true }
        """
        # Verificar restaurante
        try:
            rest = Restaurante.objects.get(pk=restaurante_id)
        except Restaurante.DoesNotExist:
            return Response({"detail": "Restaurante no existe."}, status=status.HTTP_404_NOT_FOUND)

        role = getattr(request.user, "role", None)
        if role not in (Roles.ADMIN, Roles.GERENTE):
            return Response({"detail": "Solo ADMIN o GERENTE pueden crear mesas."}, status=status.HTTP_403_FORBIDDEN)

        # Si es GERENTE, solo en su propio restaurante
        if role == Roles.GERENTE:
            if not request.user.restaurante_id or request.user.restaurante_id != rest.id:
                return Response({"detail": "No autorizado para este restaurante."}, status=status.HTTP_403_FORBIDDEN)

        # Validar datos y crear
        serializer = MesaCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        try:
            mesa = Mesa.objects.create(
                restaurante=rest,
                numero=serializer.validated_data["numero"],
                capacidad=serializer.validated_data.get("capacidad", 2),
                activa=serializer.validated_data.get("activa", True),
            )
        except IntegrityError:
            # viola unique_together (restaurante, numero)
            return Response(
                {"numero": ["Ya existe una mesa con ese número en este restaurante."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(MesaSerializer(mesa).data, status=status.HTTP_201_CREATED)    
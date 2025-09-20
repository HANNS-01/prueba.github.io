from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import MyTokenObtainPairSerializer, MeSerializer, RecepcionistaCreateSerializer
from rest_framework import permissions, status
from .models import Roles
from users.permissions import RoleRequired
from .serializers import GerenteCreateSerializer

from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from restaurantes.models import Restaurante  
from .serializers import ClienteRegisterSerializer




class LoginView(TokenObtainPairView):
    permission_classes = (AllowAny,)
    serializer_class = MyTokenObtainPairSerializer

class MeView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(MeSerializer(request.user).data)
    
    


class AdminOnlyView(APIView):
    permission_classes = [RoleRequired]

    def get_permissions(self):
        perms = super().get_permissions()
        for p in perms:
            if isinstance(p, RoleRequired):
                p.required_roles = [Roles.ADMIN]
        return perms

    def get(self, request):
        return Response({"ok": True, "msg": "Solo admin"})
    
    
    
class CrearRecepcionistaView(APIView):
    """
    POST /api/v1/usuarios/recepcionistas/
    - GERENTE: crea recepcionista para su propio restaurante (no envía restaurante_id).
    - ADMIN: debe enviar restaurante_id en el body.
    Body JSON: { "username": "...", "email": "...", "password": "...", [ "restaurante_id": 1 ] }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        # Check de rol (solo ADMIN o GERENTE)
        if getattr(request.user, "role", None) not in (Roles.ADMIN, Roles.GERENTE):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        serializer = RecepcionistaCreateSerializer(data=request.data, context={"request": request})
        if serializer.is_valid():
            user = serializer.save()
            return Response(
                {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": user.role,
                    "restaurante_id": user.restaurante_id,
                },
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)  
    

#Crear Gerentes solo ADMIN
class CrearGerenteView(APIView):
    """
    POST /api/v1/usuarios/gerentes/
    SOLO ADMIN. Body: { "username": "...", "email": "...", "password": "...", "restaurante_id": 1 }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        # LOG: quién intenta crear
        print("[CrearGerente] user:", request.user.username, "role:", getattr(request.user, "role", None))
        print("[CrearGerente] payload:", request.data)

        # Solo ADMIN
        if getattr(request.user, "role", None) != Roles.ADMIN:
            print("[CrearGerente] ERROR: rol no autorizado")
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        serializer = GerenteCreateSerializer(data=request.data, context={"request": request})
        if serializer.is_valid():
            try:
                user = serializer.save()
                print("[CrearGerente] OK: creado id", user.id)
                return Response(
                    {
                        "id": user.id,
                        "username": user.username,
                        "email": user.email,
                        "role": user.role,
                        "restaurante_id": user.restaurante_id,
                    },
                    status=status.HTTP_201_CREATED,
                )
            except Exception as e:
                import traceback
                traceback.print_exc()
                print("[CrearGerente] EXCEPTION:", str(e))
                return Response({"detail": "Error al guardar", "error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        else:
            # LOG: muestra exactamente qué validación falló (400)
            print("[CrearGerente] VALIDATION ERRORS:", serializer.errors)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        
class AsignarRestauranteAGerenteView(APIView):
    """
    POST /api/v1/usuarios/gerentes/<gerente_id>/asignar_restaurante/
    Body: { "restaurante_id": <int> }
    Solo ADMIN.
    """
    permission_classes = [IsAuthenticated, RoleRequired]

    def get_permissions(self):
        perms = super().get_permissions()
        # fuerza rol ADMIN usando tu mismo permiso RoleRequired
        for p in perms:
            if isinstance(p, RoleRequired):
                p.required_roles = [Roles.ADMIN]
        return perms

    def post(self, request, gerente_id: int):
        restaurante_id = request.data.get("restaurante_id")
        if not restaurante_id:
            return Response({"detail": "restaurante_id es requerido"}, status=status.HTTP_400_BAD_REQUEST)

        U = get_user_model()
        gerente = get_object_or_404(U, pk=gerente_id)
        if getattr(gerente, "role", None) != Roles.GERENTE:
            return Response({"detail": "El usuario no es GERENTE"}, status=status.HTTP_400_BAD_REQUEST)

        restaurante = get_object_or_404(Restaurante, pk=restaurante_id)
        gerente.restaurante = restaurante
        gerente.save(update_fields=["restaurante"])

        return Response({"ok": True, "gerente_id": gerente.id, "restaurante_id": restaurante.id}, status=status.HTTP_200_OK) 
    
    
class RegisterClienteView(APIView):
    """
    POST /api/v1/auth/register/
    Crea un usuario con rol CLIENTE.
    Body JSON: { "username": "...", "email": "...", "password": "********", "first_name": "", "last_name": "" }
    """
    permission_classes = (AllowAny,)

    def post(self, request):
        ser = ClienteRegisterSerializer(data=request.data)
        if ser.is_valid():
            user = ser.save()
            return Response(
                {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": getattr(user, "role", None),
                },
                status=status.HTTP_201_CREATED,
            )
        return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)           
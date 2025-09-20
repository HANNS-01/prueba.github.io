
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status

from .serializers import ReservaCreateSerializer, ReservaSerializer


from .models import Reserva, EstadoReserva
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from restaurantes.models import Restaurante, Mesa
from .models import Reserva, EstadoReserva

from datetime import timedelta
from users.models import Roles
from restaurantes.serializers import MesaSerializer  # ← usaremos el serializer de mesa

class ReservaCreateView(APIView):
    """
    POST /api/v1/reservas/ → Crea una reserva
    Roles permitidos:
      - CLIENTE: puede reservar en cualquier restaurante
      - RECEPCIONISTA: solo en su restaurante (request.user.restaurante_id)
      - ADMIN: puede reservar en cualquier restaurante
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        role = getattr(request.user, "role", None)

        # Solo estos roles pueden crear
        if role not in (Roles.CLIENTE, Roles.RECEPCIONISTA, Roles.ADMIN):
            return Response({"detail": "Este rol no puede crear reservas."},
                            status=status.HTTP_403_FORBIDDEN)

        # Si es recepcionista: validar que reserva sea en su restaurante
        if role == Roles.RECEPCIONISTA:
            rest_id = request.data.get("restaurante")
            if not rest_id:
                return Response({"restaurante": ["Este campo es obligatorio."]},
                                status=status.HTTP_400_BAD_REQUEST)
            try:
                rest_id = int(rest_id)
            except ValueError:
                return Response({"restaurante": ["Debe ser un ID numérico."]},
                                status=status.HTTP_400_BAD_REQUEST)

            if not request.user.restaurante_id or rest_id != request.user.restaurante_id:
                return Response({"detail": "Recepcionista solo puede reservar en su restaurante."},
                                status=status.HTTP_403_FORBIDDEN)

        # Continúa con la validación habitual del serializer
        serializer = ReservaCreateSerializer(data=request.data, context={"request": request})
        if serializer.is_valid():
            reserva = serializer.save()
            return Response(ReservaSerializer(reserva).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MisReservasView(APIView):
    """
    GET /api/v1/reservas/mias/ → Lista reservas del usuario autenticado
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = Reserva.objects.filter(cliente=request.user).order_by("-start_time")
        data = ReservaSerializer(qs, many=True).data
        return Response(data, status=status.HTTP_200_OK)

# Create your views here.

class CancelarReservaView(APIView):
    """
    POST /api/v1/reservas/<int:reserva_id>/cancelar/
    Solo el cliente dueño puede cancelar si está en estado PENDIENTE
    y aún no ha iniciado.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, reserva_id: int):
        reserva = get_object_or_404(Reserva, pk=reserva_id, cliente=request.user)

        if reserva.estado != EstadoReserva.PENDIENTE:
            return Response(
                {"detail": "La reserva no está en estado cancelable."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()
        if now >= reserva.start_time:
            return Response(
                {"detail": "La reserva ya inició, no se puede cancelar."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reserva.estado = EstadoReserva.CANCELADA_CLIENTE
        reserva.save()
        return Response(ReservaSerializer(reserva).data, status=status.HTTP_200_OK)
    

class ReservasDelDiaView(APIView):
    """
    GET /api/v1/reservas/dia/?restaurante_id=1&fecha=2025-09-14
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        restaurante_id = request.GET.get("restaurante_id")
        fecha_str = request.GET.get("fecha")
        if not restaurante_id or not fecha_str:
            return Response({"detail": "Parámetros requeridos: restaurante_id y fecha (YYYY-MM-DD)."},
                            status=status.HTTP_400_BAD_REQUEST)

        fecha = parse_date(fecha_str)
        if not fecha:
            return Response({"detail": "Fecha inválida. Usa formato YYYY-MM-DD."},
                            status=status.HTTP_400_BAD_REQUEST)

        qs = (Reserva.objects
              .filter(restaurante_id=restaurante_id,
                      start_time__date=fecha)
              .order_by("start_time"))
        data = ReservaSerializer(qs, many=True).data
        return Response(data, status=status.HTTP_200_OK)    
    
class ConfirmarReservaView(APIView):
    """
    POST /api/v1/reservas/<int:reserva_id>/confirmar/
    Roles permitidos: ADMIN, GERENTE, RECEPCIONISTA.
    Si no es ADMIN, solo puede confirmar reservas de su restaurante.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, reserva_id: int):
        if getattr(request.user, "role", None) not in (Roles.ADMIN, Roles.GERENTE, Roles.RECEPCIONISTA):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        reserva = get_object_or_404(Reserva, pk=reserva_id)

        # Si no es ADMIN, debe pertenecer al mismo restaurante
        if request.user.role != Roles.ADMIN:
            if not request.user.restaurante_id or request.user.restaurante_id != reserva.restaurante_id:
                return Response({"detail": "No autorizado para este restaurante."}, status=status.HTTP_403_FORBIDDEN)

        if reserva.estado != EstadoReserva.PENDIENTE:
            return Response({"detail": "La reserva no está en estado PENDIENTE."},
                            status=status.HTTP_400_BAD_REQUEST)

        reserva.estado = EstadoReserva.CONFIRMADA
        reserva.save()
        return Response(ReservaSerializer(reserva).data, status=status.HTTP_200_OK)


class LiberarNoShowView(APIView):
    """
    POST /api/v1/reservas/<int:reserva_id>/liberar/
    Roles: ADMIN, GERENTE, RECEPCIONISTA.
    Si no es ADMIN, solo puede liberar reservas de su restaurante.
    Reglas: reserva PENDIENTE y pasado el margen de 15 min.
    """
    permission_classes = [permissions.IsAuthenticated]
    MARGEN_MINUTOS = 15

    def post(self, request, reserva_id: int):
        if getattr(request.user, "role", None) not in (Roles.ADMIN, Roles.GERENTE, Roles.RECEPCIONISTA):
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        reserva = get_object_or_404(Reserva, pk=reserva_id)

        # Si no es ADMIN, debe pertenecer al mismo restaurante
        if request.user.role != Roles.ADMIN:
            if not request.user.restaurante_id or request.user.restaurante_id != reserva.restaurante_id:
                return Response({"detail": "No autorizado para este restaurante."}, status=status.HTTP_403_FORBIDDEN)

        if reserva.estado != EstadoReserva.PENDIENTE:
            return Response({"detail": "Solo reservas PENDIENTE pueden liberarse."},
                            status=status.HTTP_400_BAD_REQUEST)

        margen = timedelta(minutes=self.MARGEN_MINUTOS)
        if timezone.now() < reserva.start_time + margen:
            return Response({"detail": "Aún está dentro del margen de espera."},
                            status=status.HTTP_400_BAD_REQUEST)

        reserva.estado = EstadoReserva.LIBERADA_NOSHOW
        reserva.save()
        return Response(ReservaSerializer(reserva).data, status=status.HTTP_200_OK)
    
    

class MesasDisponiblesView(APIView):
    """
    GET /api/v1/restaurantes/<restaurante_id>/mesas-disponibles/?start_time=ISO&end_time=ISO
    Ejemplo:
    /api/v1/restaurantes/1/mesas-disponibles/?start_time=2025-09-14T21:00:00Z&end_time=2025-09-14T22:00:00Z
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, restaurante_id: int):
        start_str = request.GET.get("start_time")
        end_str = request.GET.get("end_time")
        if not start_str or not end_str:
            return Response({"detail": "Faltan parámetros: start_time y end_time (ISO 8601)."},
                            status=status.HTTP_400_BAD_REQUEST)

        start = parse_datetime(start_str)
        end = parse_datetime(end_str)
        if not start or not end or start >= end:
            return Response({"detail": "Fechas inválidas. Usa ISO 8601 y start_time < end_time."},
                            status=status.HTTP_400_BAD_REQUEST)

        rest = get_object_or_404(Restaurante, pk=restaurante_id, activo=True)
        mesas_qs = rest.mesas.filter(activa=True)

        # Mesas ocupadas por reservas PENDIENTE o CONFIRMADA que solapen
        ocupadas_ids = (mesas_qs
                        .filter(reservas__estado__in=[EstadoReserva.PENDIENTE, EstadoReserva.CONFIRMADA],
                                reservas__start_time__lt=end,
                                reservas__end_time__gt=start)
                        .values_list("id", flat=True)
                        .distinct())

        disponibles = mesas_qs.exclude(id__in=ocupadas_ids).order_by("numero")
        data = MesaSerializer(disponibles, many=True).data
        return Response(data, status=status.HTTP_200_OK)   
    


class ReservasDeMiRestauranteView(APIView):
    """
    GET /api/v1/recepcion/reservas/?fecha=YYYY-MM-DD
    - RECEPCIONISTA/GERENTE: usa su propio restaurante (user.restaurante).
    - ADMIN: debe pasar ?restaurante_id=<id>.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        rol = getattr(request.user, "role", None)
        fecha_str = request.GET.get("fecha")
        from django.utils.dateparse import parse_date
        from django.utils import timezone

        # Fecha (por defecto hoy)
        fecha = parse_date(fecha_str) if fecha_str else timezone.localdate()
        if not fecha:
            return Response({"detail": "Fecha inválida. Usa YYYY-MM-DD."}, status=status.HTTP_400_BAD_REQUEST)

        # Determinar restaurante
        if rol in (Roles.RECEPCIONISTA, Roles.GERENTE):
            if not request.user.restaurante_id:
                return Response({"detail": "El usuario no tiene restaurante asignado."}, status=status.HTTP_400_BAD_REQUEST)
            rest_id = request.user.restaurante_id
        elif rol == Roles.ADMIN:
            rest_id = request.GET.get("restaurante_id")
            if not rest_id:
                return Response({"detail": "ADMIN debe indicar restaurante_id."}, status=status.HTTP_400_BAD_REQUEST)
        else:
            return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        qs = (Reserva.objects
              .filter(restaurante_id=rest_id, start_time__date=fecha)
              .order_by("start_time"))
        data = ReservaSerializer(qs, many=True).data
        return Response(data, status=status.HTTP_200_OK)     
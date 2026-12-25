from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import viewsets, status, permissions
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from .models import Client, TeamMember, VideoDeliverable
from .serializers import ClientSerializer, TeamMemberSerializer, VideoDeliverableSerializer


def is_owner(user):
    return (
        user.is_authenticated
        and (user.is_superuser or (hasattr(user, "profile") and user.profile.role == "Owner"))
    )


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user.is_authenticated
        return is_owner(request.user)


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def login_view(request):
    username = request.data.get("username", "").strip()
    password = request.data.get("password", "")
    user = authenticate(username=username, password=password)
    if not user:
        return Response({"detail": "Invalid User ID or password."}, status=status.HTTP_401_UNAUTHORIZED)

    token, _ = Token.objects.get_or_create(user=user)
    profile = getattr(user, "profile", None)
    return Response({
        "token": token.key,
        "username": user.username,
        "name": profile.name if profile else user.username,
        "role": profile.role if profile else ("Owner" if user.is_superuser else "Member"),
    })


@api_view(["POST"])
def logout_view(request):
    if request.user.is_authenticated:
        Token.objects.filter(user=request.user).delete()
    return Response({"detail": "Logged out."})


class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.all().order_by("name")
    serializer_class = ClientSerializer
    permission_classes = [permissions.IsAuthenticated]

class TeamMemberViewSet(viewsets.ModelViewSet):
    queryset = TeamMember.objects.select_related("user").all().order_by("-role", "name")
    serializer_class = TeamMemberSerializer
    permission_classes = [IsOwnerOrReadOnly]

    def create(self, request, *args, **kwargs):
        name = request.data.get("name", "").strip()
        username = request.data.get("username", "").strip()
        password = request.data.get("password", "")
        role = request.data.get("role", "Member")

        if not name or not username or not password:
            return Response(
                {"detail": "Name, User ID, and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if User.objects.filter(username=username).exists():
            return Response(
                {"detail": "That User ID is already taken."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.create_user(username=username, password=password)
        member = TeamMember.objects.create(user=user, name=name, role=role)
        return Response(TeamMemberSerializer(member).data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        member = self.get_object()
        user = member.user
        member.delete()
        if user and not user.is_superuser:
            user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class VideoDeliverableViewSet(viewsets.ModelViewSet):
    queryset = VideoDeliverable.objects.select_related("client", "assigned_to").all().order_by("-id")
    serializer_class = VideoDeliverableSerializer

    def create(self, request, *args, **kwargs):
        if not is_owner(request.user):
            return Response({"detail": "Only the Owner can add videos."}, status=status.HTTP_403_FORBIDDEN)
        return super().create(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if not is_owner(request.user):
            return Response({"detail": "Only the Owner can delete videos."}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        video = self.get_object()
        profile = getattr(request.user, "profile", None)
        actor = profile.name if profile else request.user.username

        if not is_owner(request.user):
            # Members can ONLY update status
            new_status = request.data.get("status")
            if not new_status:
                return Response({"detail": "Members can only change video status."}, status=status.HTTP_403_FORBIDDEN)
            video.status = new_status
            video.updated_by = actor
            video.save()
            return Response(VideoDeliverableSerializer(video).data)

        request_data = request.data.copy()
        request_data["updated_by"] = actor
        serializer = self.get_serializer(video, data=request_data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
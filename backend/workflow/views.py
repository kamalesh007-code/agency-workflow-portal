from rest_framework import viewsets
from .models import Client, TeamMember, VideoDeliverable
from .serializers import ClientSerializer, TeamMemberSerializer, VideoDeliverableSerializer

class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.all().order_by("name")
    serializer_class = ClientSerializer

class TeamMemberViewSet(viewsets.ModelViewSet):
    queryset = TeamMember.objects.all().order_by("-role", "name")
    serializer_class = TeamMemberSerializer

class VideoDeliverableViewSet(viewsets.ModelViewSet):
    queryset = VideoDeliverable.objects.select_related("client", "assigned_to").all().order_by("-id")
    serializer_class = VideoDeliverableSerializer
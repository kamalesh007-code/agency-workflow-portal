from rest_framework import viewsets
from .models import Client, VideoDeliverable
from .serializers import ClientSerializer, VideoDeliverableSerializer


class ClientViewSet(viewsets.ModelViewSet):
    queryset = Client.objects.all().order_by("id")
    serializer_class = ClientSerializer


class VideoDeliverableViewSet(viewsets.ModelViewSet):
    queryset = VideoDeliverable.objects.select_related("client").order_by("-id")
    serializer_class = VideoDeliverableSerializer
from rest_framework import serializers
from .models import Client, VideoDeliverable


class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = ["id", "name", "niche"]


class VideoDeliverableSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.name", read_only=True)
    client_niche = serializers.CharField(source="client.niche", read_only=True)

    class Meta:
        model = VideoDeliverable
        fields = [
            "id",
            "client",
            "client_name",
            "client_niche",
            "title",
            "status",
            "due_date",
        ]
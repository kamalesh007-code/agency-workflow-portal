from rest_framework import serializers
from .models import Client, TeamMember, VideoDeliverable

class ClientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Client
        fields = "__all__"

class TeamMemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = TeamMember
        fields = "__all__"

class VideoDeliverableSerializer(serializers.ModelSerializer):
    client_name = serializers.ReadOnlyField(source="client.name")
    client_niche = serializers.ReadOnlyField(source="client.niche")
    assigned_name = serializers.ReadOnlyField(source="assigned_to.name")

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
            "assigned_to",
            "assigned_name",
            "updated_by",
            "updated_at",
        ]
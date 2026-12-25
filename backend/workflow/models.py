from django.db import models
from django.contrib.auth.models import User


class Client(models.Model):
    name = models.CharField(max_length=120)
    niche = models.CharField(max_length=120, default="General")

    def __str__(self):
        return self.name


class TeamMember(models.Model):
    ROLE_CHOICES = [
        ("Owner", "Owner"),
        ("Member", "Member"),
    ]
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile", null=True, blank=True)
    name = models.CharField(max_length=100)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="Member")

    def __str__(self):
        return f"{self.name} ({self.role})"


class VideoDeliverable(models.Model):
    STATUS_CHOICES = [
        ("Scripted", "Scripted"),
        ("Shot", "Shot"),
        ("Edited", "Edited"),
        ("Posted", "Posted"),
    ]
    client = models.ForeignKey(Client, on_delete=models.CASCADE, related_name="videos")
    title = models.CharField(max_length=200)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Scripted")
    due_date = models.DateField(null=True, blank=True)
    assigned_to = models.ForeignKey(
        TeamMember, on_delete=models.SET_NULL, null=True, blank=True, related_name="assigned_videos"
    )
    updated_by = models.CharField(max_length=100, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title
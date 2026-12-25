from django.db import models


class Client(models.Model):
    name = models.CharField(max_length=120)
    niche = models.CharField(max_length=120)

    def __str__(self):
        return self.name


class VideoDeliverable(models.Model):
    STATUS_CHOICES = [
        ("Scripted", "Scripted"),
        ("Shot", "Shot"),
        ("Edited", "Edited"),
        ("Posted", "Posted"),
    ]
    client = models.ForeignKey(Client, related_name="videos", on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Scripted")
    due_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.client.name} - {self.title}"
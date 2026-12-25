from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ClientViewSet, TeamMemberViewSet, VideoDeliverableViewSet

router = DefaultRouter()
router.register("clients", ClientViewSet)
router.register("team", TeamMemberViewSet)
router.register("videos", VideoDeliverableViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
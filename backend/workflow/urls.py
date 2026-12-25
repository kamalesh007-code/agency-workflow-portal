from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ClientViewSet,
    TeamMemberViewSet,
    VideoDeliverableViewSet,
    login_view,
    logout_view,
)

router = DefaultRouter()
router.register("clients", ClientViewSet)
router.register("team", TeamMemberViewSet)
router.register("videos", VideoDeliverableViewSet)

urlpatterns = [
    path("login/", login_view),
    path("logout/", logout_view),
    path("", include(router.urls)),
]
from django.urls import path
from .views import DetectView, HealthView, ExifOnlyView

urlpatterns = [
    path('detect/',            DetectView.as_view(),    name='detect'),
    path('detect/exif-only/',  ExifOnlyView.as_view(),  name='exif-only'),
    path('health/',            HealthView.as_view(),    name='health'),
]

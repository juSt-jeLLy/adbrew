from django.urls import path
from .views import TodoListView

urlpatterns = [
    path("todos", TodoListView.as_view(), name="todos-without-slash"),
    path("todos/", TodoListView.as_view(), name="todos"),
]

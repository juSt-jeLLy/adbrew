import logging
import os
from pymongo import MongoClient
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from .todos import (
    TodoValidationError,
    create_todo,
    ensure_collection_indexes,
    list_todos,
    parse_pagination,
)

mongo_host = os.getenv("MONGO_HOST", "127.0.0.1")
mongo_port = os.getenv("MONGO_PORT", "27017")
mongo_uri = "mongodb://" + mongo_host + ":" + mongo_port
db = MongoClient(mongo_uri)["test_db"]
todos_collection = db["todos"]
ensure_collection_indexes(todos_collection)
logger = logging.getLogger(__name__)


class TodoListView(APIView):
    def get(self, request):
        try:
            page, page_size = parse_pagination(request.query_params)
            return Response(
                list_todos(todos_collection, page, page_size),
                status=status.HTTP_200_OK,
            )
        except TodoValidationError as error:
            return Response(error.to_dict(), status=error.status_code)
        except Exception:
            logger.exception("Failed to fetch todos from MongoDB")
            return Response(
                {
                    "data": None,
                    "meta": None,
                    "error": {
                        "code": "internal_error",
                        "message": "Unable to fetch todo items right now.",
                        "details": None,
                    },
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def post(self, request):
        try:
            return Response(
                create_todo(todos_collection, request.data),
                status=status.HTTP_201_CREATED,
            )
        except TodoValidationError as error:
            return Response(error.to_dict(), status=error.status_code)
        except Exception:
            logger.exception("Failed to create todo in MongoDB")
            return Response(
                {
                    "data": None,
                    "meta": None,
                    "error": {
                        "code": "internal_error",
                        "message": "Unable to create the todo item right now.",
                        "details": None,
                    },
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

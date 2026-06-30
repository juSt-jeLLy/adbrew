from datetime import datetime, timezone
import math
from bson.objectid import ObjectId
from pymongo import DESCENDING

DEFAULT_PAGE = 1
DEFAULT_PAGE_SIZE = 5
MAX_PAGE_SIZE = 25
MAX_DESCRIPTION_LENGTH = 200
ALLOWED_FIELDS = {"description"}


class TodoValidationError(Exception):
    def __init__(self, message, field=None, code="validation_error", status_code=400):
        super().__init__(message)
        self.message = message
        self.field = field
        self.code = code
        self.status_code = status_code

    def to_dict(self):
        details = None
        if self.field:
            details = {"field": self.field}

        return {
            "data": None,
            "meta": None,
            "error": {
                "code": self.code,
                "message": self.message,
                "details": details,
            },
        }


def ensure_collection_indexes(collection):
    collection.create_index([("created_at", DESCENDING), ("_id", DESCENDING)])


def parse_int(value, field_name, default_value, minimum, maximum):
    if value in (None, ""):
        return default_value

    try:
        parsed_value = int(value)
    except (TypeError, ValueError):
        raise TodoValidationError(
            f"{field_name} must be an integer between {minimum} and {maximum}.",
            field=field_name,
        )

    if parsed_value < minimum or parsed_value > maximum:
        raise TodoValidationError(
            f"{field_name} must be an integer between {minimum} and {maximum}.",
            field=field_name,
        )

    return parsed_value


def parse_pagination(query_params):
    page = parse_int(
        query_params.get("page"),
        "page",
        DEFAULT_PAGE,
        minimum=1,
        maximum=100000,
    )
    page_size = parse_int(
        query_params.get("page_size"),
        "page_size",
        DEFAULT_PAGE_SIZE,
        minimum=1,
        maximum=MAX_PAGE_SIZE,
    )
    return page, page_size


def normalize_create_payload(payload):
    if not isinstance(payload, dict):
        raise TodoValidationError("Request body must be a JSON object.", code="invalid_payload")

    unexpected_fields = sorted(set(payload.keys()) - ALLOWED_FIELDS)
    if unexpected_fields:
        raise TodoValidationError(
            f"Unexpected field(s): {', '.join(unexpected_fields)}.",
            code="invalid_payload",
        )

    description = payload.get("description")
    if not isinstance(description, str):
        raise TodoValidationError("description must be a string.", field="description")

    normalized_description = " ".join(description.split()).strip()
    if not normalized_description:
        raise TodoValidationError("description is required.", field="description")

    if len(normalized_description) > MAX_DESCRIPTION_LENGTH:
        raise TodoValidationError(
            f"description must be {MAX_DESCRIPTION_LENGTH} characters or fewer.",
            field="description",
        )

    return {
        "description": normalized_description,
        "created_at": datetime.now(timezone.utc),
    }


def serialize_todo(document):
    created_at = document.get("created_at") or document["_id"].generation_time
    if created_at and created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)

    return {
        "id": str(document["_id"]),
        "description": document["description"],
        "created_at": created_at.isoformat().replace("+00:00", "Z") if created_at else None,
    }


def list_todos(collection, page, page_size):
    total_items = collection.count_documents({})
    total_pages = max(1, math.ceil(total_items / page_size)) if total_items else 1

    if page > total_pages and total_items:
        raise TodoValidationError(
            f"page must be between 1 and {total_pages}.",
            field="page",
        )

    skip = (page - 1) * page_size
    documents = list(
        collection.find()
        .sort([("created_at", DESCENDING), ("_id", DESCENDING)])
        .skip(skip)
        .limit(page_size)
    )

    return {
        "data": {
            "todos": [serialize_todo(document) for document in documents],
        },
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total_items,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_previous": page > 1 and total_items > 0,
        },
        "error": None,
    }


def create_todo(collection, payload):
    todo_document = normalize_create_payload(payload)
    insert_result = collection.insert_one(todo_document)
    created_todo = collection.find_one({"_id": ObjectId(insert_result.inserted_id)})
    return {
        "data": {
            "todo": serialize_todo(created_todo),
        },
        "meta": None,
        "error": None,
    }

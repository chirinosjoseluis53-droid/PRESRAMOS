from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt


def roles_required(*roles):
    """Decorator to require one of the given roles in JWT 'role' claim."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            claims = get_jwt()
            role = claims.get('role') or claims.get('rol')
            if role not in roles:
                return jsonify({'success': False, 'error': 'Insufficient role permissions'}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator

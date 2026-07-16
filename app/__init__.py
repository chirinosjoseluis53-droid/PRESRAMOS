import os
from flask import Flask, jsonify
from dotenv import load_dotenv
import os
import logging
from logging.handlers import RotatingFileHandler

from .config import DevelopmentConfig, ProductionConfig
from .extensions import db, cors, jwt, migrate

# Load environment variables from .env if present
load_dotenv()


def configure_logging(app):
    logs_dir = os.path.join(app.root_path, '..', 'logs')
    os.makedirs(logs_dir, exist_ok=True)
    handler = RotatingFileHandler(os.path.join(logs_dir, 'app.log'), maxBytes=1024 * 1024 * 5, backupCount=5)
    formatter = logging.Formatter('%(asctime)s %(levelname)s %(name)s: %(message)s')
    handler.setFormatter(formatter)
    handler.setLevel(logging.INFO)
    app.logger.addHandler(handler)
    # Also set basic logging level
    logging.getLogger().setLevel(logging.INFO)


def create_app(config_name=None):
    """Application factory."""
    app = Flask(__name__, instance_relative_config=False)

    # Select config
    env_name = config_name or os.getenv('FLASK_ENV', os.getenv('APP_CONFIG', 'development'))
    if env_name == 'production' or env_name.lower() == 'production':
        app.config.from_object(ProductionConfig)
    else:
        app.config.from_object(DevelopmentConfig)

    # Initialise extensions
    db.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config.get('CORS_ORIGINS', '*')}})
    jwt.init_app(app)
    migrate.init_app(app, db)

    # Configure logging
    configure_logging(app)

    # Register blueprints (routes are defined in separate modules)
    # Import each blueprint defensively to allow partial codebases during refactor.
    def try_register(module_path, bp_name='bp', url_prefix=None):
        try:
            mod = __import__(module_path, fromlist=[bp_name])
            bp = getattr(mod, bp_name)
            if url_prefix:
                app.register_blueprint(bp, url_prefix=url_prefix)
            else:
                app.register_blueprint(bp)
        except Exception as e:
            app.logger.info(f"Blueprint {module_path} not registered: {e}")

    try_register('app.routes.auth', 'auth_bp', '/api/v1')
    try_register('app.routes.clientes', 'clientes_bp', '/api/v1')
    try_register('app.routes.prestamos', 'prestamos_bp', '/api/v1')
    try_register('app.routes.pagos', 'pagos_bp', '/api/v1')
    try_register('app.routes.dashboard', 'dashboard_bp', '/api/v1')
    try_register('app.routes.uploads', 'uploads_bp', '/api/v1')
    try_register('app.routes.web', 'web_bp')  # UI routes (no prefix)

    # JWT callbacks for token revocation and error handling
    jwt_mgr = app.extensions.get('jwt')
    if jwt_mgr:
        # Import inside block to avoid circular imports during module import
        from app.models import RevokedToken

        @jwt_mgr.token_in_blocklist_loader
        def check_if_token_revoked(jwt_header, jwt_payload):
            jti = jwt_payload.get('jti')
            return RevokedToken.query.filter_by(jti=jti).first() is not None

        @jwt_mgr.revoked_token_loader
        def revoked_token_callback(jwt_header, jwt_payload):
            return jsonify({'success': False, 'error': 'Token revocado'}), 401

        @jwt_mgr.expired_token_loader
        def expired_token_callback(jwt_header, jwt_payload):
            return jsonify({'success': False, 'error': 'Token expirado'}), 401

        @jwt_mgr.invalid_token_loader
        def invalid_token_callback(error_string):
            return jsonify({'success': False, 'error': 'Token inválido'}), 401

    # Generic health check
    @app.route('/api/v1/health')
    def health_check():
        return jsonify({'status': 'ok', 'message': 'Server is running'})

    # Generic error handler to avoid leaking internals
    @app.errorhandler(Exception)
    def handle_exception(e):
        app.logger.exception('Unhandled exception')
        return jsonify({'success': False, 'error': 'Internal server error'}), 500

    return app

"""
Script helper para gestionar migraciones de la base de datos usando Flask-Migrate.

Uso:
  python scripts/manage_migrations.py init
  python scripts/manage_migrations.py migrate -m "mensaje"
  python scripts/manage_migrations.py upgrade
  python scripts/manage_migrations.py revision -m "mensaje"
  python scripts/manage_migrations.py stamp head

Nota: Ejecutar desde el virtualenv del proyecto.
"""
import sys
import argparse
from flask_migrate import init as _init, migrate as _migrate, upgrade as _upgrade, revision as _revision, stamp as _stamp

from app import create_app, db


def main():
    parser = argparse.ArgumentParser(description='Manage DB migrations')
    subparsers = parser.add_subparsers(dest='command')

    subparsers.add_parser('init')

    migrate_parser = subparsers.add_parser('migrate')
    migrate_parser.add_argument('-m', '--message', default='auto')

    subparsers.add_parser('upgrade')

    revision_parser = subparsers.add_parser('revision')
    revision_parser.add_argument('-m', '--message', default='revision')

    stamp_parser = subparsers.add_parser('stamp')
    stamp_parser.add_argument('rev', nargs='?', default='head')

    args = parser.parse_args()

    app = create_app()
    with app.app_context():
        if args.command == 'init':
            _init(directory='migrations')
        elif args.command == 'migrate':
            _migrate(message=args.message, directory='migrations')
        elif args.command == 'upgrade':
            _upgrade(directory='migrations')
        elif args.command == 'revision':
            _revision(message=args.message, directory='migrations')
        elif args.command == 'stamp':
            _stamp(revision=args.rev, directory='migrations')
        else:
            parser.print_help()


if __name__ == '__main__':
    main()

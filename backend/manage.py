#!/usr/bin/env python
"""
Django-like management script for FastAPI application
Commands:
    python manage.py makemigrations    # Create migration files
    python manage.py migrate           # Apply migrations to database
    python manage.py createsuperuser   # Create admin/superuser
    python manage.py runserver         # Run development server
    python manage.py shell             # Open interactive shell
    python manage.py dbshell           # Open database shell
"""

import os
import sys
import argparse
import subprocess
from datetime import datetime

# Add app to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def run_makemigrations():
    """Create migration files based on model changes"""
    print("ðŸ“ Creating migration files...")
    
    try:
        # Import models to ensure they're registered
        from app.models import Base
        from app.core.database import engine
        from alembic.config import Config
        from alembic import command
        
        # Create alembic configuration
        alembic_cfg = Config("alembic.ini")
        
        # Generate migration
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        message = f"auto_migration_{timestamp}"
        
        command.revision(alembic_cfg, autogenerate=True, message=message)
        print(f"âœ… Migration created successfully!")
        
    except Exception as e:
        print(f"âŒ Error creating migrations: {e}")
        print("\nðŸ“Œ Make sure alembic is initialized and configured.")
        print("   Run 'alembic init alembic' if not already done.")

def run_migrate():
    """Apply migrations to database"""
    print("ðŸš€ Applying migrations to database...")
    
    try:
        from alembic.config import Config
        from alembic import command
        
        alembic_cfg = Config("alembic.ini")
        command.upgrade(alembic_cfg, "head")
        
        print("âœ… Database migrations completed successfully!")
        
    except Exception as e:
        print(f"âŒ Error applying migrations: {e}")
        print("\nðŸ“Œ Trying direct table creation fallback...")
        
        # Fallback: create tables directly if alembic fails
        try:
            from app.core.database import engine
            from app.models import Base
            
            print("Creating tables directly...")
            Base.metadata.create_all(bind=engine)
            print("âœ… Tables created successfully!")
            
        except Exception as fallback_error:
            print(f"âŒ Fallback also failed: {fallback_error}")

def run_createsuperuser():
    """Create a superuser/admin user"""
    print("ðŸ‘¤ Creating superuser...")
    
    import getpass
    from app.core.database import SessionLocal
    from app.models.user import User
    from app.core.security import get_password_hash
    
    db = SessionLocal()
    
    try:
        # Get user input
        email = input("Email: ").strip()
        
        # Check if user exists
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            print(f"âŒ User with email '{email}' already exists!")
            return
        
        # Get password
        password = getpass.getpass("Password: ")
        password_confirm = getpass.getpass("Confirm Password: ")
        
        if password != password_confirm:
            print("âŒ Passwords do not match!")
            return
        
        full_name = input("Full Name (optional): ").strip() or None
        
        # Create user
        user = User(
            email=email,
            hashed_password=get_password_hash(password),
            full_name=full_name,
            learning_style="reading"
        )
        
        db.add(user)
        db.commit()
        db.refresh(user)
        
        print(f"âœ… Superuser created successfully!")
        print(f"   Email: {email}")
        print(f"   User ID: {user.id}")
        
    except Exception as e:
        print(f"âŒ Error creating superuser: {e}")
        db.rollback()
    finally:
        db.close()

def run_runserver():
    """Run the development server"""
    print("ðŸš€ Starting development server...")
    print("ðŸ“ Server will run at http://localhost:8000")
    print("ðŸ“ API docs at http://localhost:8000/docs")
    print("ðŸ“ Press CTRL+C to stop\n")
    
    try:
        import uvicorn
        uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
    except Exception as e:
        print(f"âŒ Error starting server: {e}")

def run_shell():
    """Open interactive Python shell with app context"""
    print("ðŸ Opening Python shell with app context...")
    print("Available: db, session, User, Course, etc.\n")
    
    from app.core.database import SessionLocal, engine
    from app.models.user import User
    from app.models.course import Course
    from app.models.study_session import StudySession
    from app.models.document import Document
    from app.models.recommendation import Recommendation
    from app.models.calendar_token import CalendarToken
    from app.core.security import get_password_hash, verify_password
    from app.config import settings
    from app.services.ai_service import get_gemini_client
    
    db = SessionLocal()
    
    # Start interactive shell
    import code
    namespace = {
        'db': db,
        'session': db,
        'engine': engine,
        'User': User,
        'Course': Course,
        'StudySession': StudySession,
        'Document': Document,
        'Recommendation': Recommendation,
        'CalendarToken': CalendarToken,
        'get_password_hash': get_password_hash,
        'verify_password': verify_password,
        'settings': settings,
        'get_gemini_client': get_gemini_client
    }
    
    code.interact(local=namespace)
    db.close()

def run_dbshell():
    """Open database shell"""
    print("ðŸ˜ Opening PostgreSQL shell...")
    
    from app.config import settings
    
    # Parse DATABASE_URL
    import re
    match = re.match(r'postgresql://([^:]+):([^@]+)@([^:]+):(\d+)/(.+)', settings.DATABASE_URL)
    
    if match:
        user, password, host, port, database = match.groups()
        print(f"Connecting to {database} on {host}:{port}...")
        
        # Run psql
        os.system(f"psql -U {user} -h {host} -p {port} -d {database}")
    else:
        print("âŒ Could not parse DATABASE_URL")
        print(f"URL: {settings.DATABASE_URL}")

def run_showmigrations():
    """Show migration status"""
    print("ðŸ“Š Migration status:")
    
    try:
        from alembic.config import Config
        from alembic import command
        
        alembic_cfg = Config("alembic.ini")
        command.current(alembic_cfg, verbose=True)
        
    except Exception as e:
        print(f"âŒ Error: {e}")

def run_makemigrations_manual():
    """Create empty migration file"""
    print("ðŸ“ Creating empty migration file...")
    
    try:
        from alembic.config import Config
        from alembic import command
        
        alembic_cfg = Config("alembic.ini")
        message = input("Migration message: ").strip() or "manual_migration"
        
        command.revision(alembic_cfg, autogenerate=False, message=message)
        print(f"âœ… Empty migration created!")
        
    except Exception as e:
        print(f"âŒ Error: {e}")

def main():
    parser = argparse.ArgumentParser(description='FastAPI Management Script')
    parser.add_argument('command', nargs='?', help='Command to run')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        print("\nAvailable commands:")
        print("  makemigrations     - Create migration files based on model changes")
        print("  migrate           - Apply migrations to database")
        print("  createsuperuser   - Create an admin/superuser")
        print("  runserver         - Start the development server")
        print("  shell             - Open interactive Python shell")
        print("  dbshell           - Open database shell")
        print("  showmigrations    - Show migration status")
        print("  makemigrations-manual - Create empty migration file")
        return
    
    command_map = {
        'makemigrations': run_makemigrations,
        'migrate': run_migrate,
        'createsuperuser': run_createsuperuser,
        'runserver': run_runserver,
        'shell': run_shell,
        'dbshell': run_dbshell,
        'showmigrations': run_showmigrations,
        'makemigrations-manual': run_makemigrations_manual,
    }
    
    if args.command in command_map:
        command_map[args.command]()
    else:
        print(f"âŒ Unknown command: {args.command}")
        print("Available commands: makemigrations, migrate, createsuperuser, runserver, shell, dbshell")

if __name__ == "__main__":
    main()
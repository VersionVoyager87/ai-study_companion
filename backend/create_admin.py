from app.core.database import SessionLocal
from app.models.user import User
from app.core.security import get_password_hash

def create_admin():
    db = SessionLocal()
    try:
        # Check if admin exists
        existing = db.query(User).filter(User.email == 'admin@example.com').first()
        if existing:
            print(f'Admin already exists: {existing.email}')
            return
        
        # Create admin
        admin = User(
            email='admin@example.com',
            hashed_password=get_password_hash('admin123'),
            full_name='Administrator',
            learning_style='reading'
        )
        db.add(admin)
        db.commit()
        print('✅ Admin created successfully!')
        print('   Email: admin@example.com')
        print('   Password: admin123')
        
    except Exception as e:
        print(f'Error: {e}')
        db.rollback()
    finally:
        db.close()

if __name__ == '__main__':
    create_admin()

import os
import sys

# Add the backend directory to the path so we can import 'main'
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

# Import the FastAPI app
from main import app

# Import the WSGI adapter (requires: pip install a2wsgi)
from a2wsgi import ASGIMiddleware

# Create the WSGI application object for PythonAnywhere
application = ASGIMiddleware(app)

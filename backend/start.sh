#!/bin/bash
# Startup script for Linux/Mac
# Run this script to start the backend server

echo "========================================"
echo "  Policy Document Management Backend  "
echo "========================================"
echo ""

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
    echo "Virtual environment created!"
    echo ""
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Check if requirements are installed
echo "Checking dependencies..."
if ! pip list | grep -q fastapi; then
    echo "Installing dependencies..."
    pip install -r requirements.txt
    echo "Dependencies installed!"
else
    echo "Dependencies already installed!"
fi

echo ""
echo "Starting FastAPI server..."
echo "Server will be available at: http://localhost:8000"
echo "API Documentation: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start the server
python main.py

import sys
print("Testing main.py import...")

try:
    import main
    print("✅ Import successful")
    print(f"FastAPI app: {main.app}")
    print(f"Meetings collection: {main.meetings_collection}")
except Exception as e:
    print(f"❌ Import failed: {e}")
    import traceback
    traceback.print_exc()

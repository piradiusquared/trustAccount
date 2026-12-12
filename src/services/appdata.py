import os

# file_path = "C://Users//Administrator//AppData//Roaming//com.administrator.simply-property//property.db"
# os.remove(file_path)

path = "C://Users//Administrator//AppData//Roaming//com.administrator.simply-property"

# List all files in the directory
for filename in os.listdir(path):
    file_path = os.path.join(path, filename)
    
    # Check if it is a file (not a subdirectory)
    if os.path.isfile(file_path):
        os.remove(file_path)  # Remove the file
        print(f"Deleted file: {filename}")
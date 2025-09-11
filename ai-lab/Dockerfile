# Use official Python image
FROM python:3.10-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Set working directory
WORKDIR /home/jupyter

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    curl \
    && apt-get clean


# Copy the requirements first
COPY requirements.txt .

# Install Python dependencies
RUN pip install --upgrade pip && pip install --no-cache-dir --only-binary=:all: -r requirements.txt

# Copy app code into the container (optional)
COPY . .

# Check if Jupyter is installed
RUN which jupyter


# Expose Jupyter port
#EXPOSE 8888

# Run Jupyter notebook
CMD ["jupyter", "notebook", "--NotebookApp.token=''", "--NotebookApp.password=''", "--ip=0.0.0.0", "--port=8888", "--allow-root", "--no-browser"]



# Expose streamlit port
EXPOSE 8501

#CMD ["streamlit", "run", "notebook_streamlit.py", "--server.port=8501", "--server.address=0.0.0.0"]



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
    python3-dev \
    libpq-dev \
    libxml2-dev \
    libxslt1-dev \
    zlib1g-dev \
    libjpeg-dev \
    libpng-dev \
    libglib2.0-0 \
    libgl1 \
    libpango1.0-0 \
 && apt-get clean && rm -rf /var/lib/apt/lists/*

# Copy the requirements first
COPY requirements.txt .

# Install Python dependencies




RUN pip install --upgrade pip setuptools wheel
RUN pip install --no-cache-dir --default-timeout=100 --retries=10 -r requirements.txt

# Install Python dependencies


# RUN pip install --no-cache-dir numpy pandas matplotlib
# RUN pip install --no-cache-dir opencv-python==4.8.1.78 pdf2image pdfplumber pillow
# RUN pip install --no-cache-dir sqlalchemy pydantic rapidfuzz==2.13.7
# RUN pip install --no-cache-dir torch==2.1.0 tensorflow-cpu==2.13.0 tf2onnx
# RUN pip install --no-cache-dir python-doctr==0.7.0
# RUN pip install --no-cache-dir langchain langchain-core langchain-openai langchain_openai langchain-community langchain_text_splitters langchain_experimental
# RUN pip install --no-cache-dir psycopg2-binary pgvector zeep pikepdf
# RUN pip install --no-cache-dir johnsnowlabs

# Copy app code into the container (optional)
COPY . .



# Check if Jupyter is installed
#RUN which jupyter


# Expose Jupyter port
#EXPOSE 8888

# Install Jupyter and kernels
RUN pip install --no-cache-dir notebook jupyterlab ipykernel typing-extensions


# Run Jupyter notebook
CMD ["jupyter", "notebook", "--NotebookApp.token=''", "--NotebookApp.password=''", "--ip=0.0.0.0", "--port=8888", "--allow-root", "--no-browser"]



# Expose streamlit port
EXPOSE 8501

#CMD ["streamlit", "run", "notebook_streamlit.py", "--server.port=8501", "--server.address=0.0.0.0"]



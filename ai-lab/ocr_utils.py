from doctr.io import DocumentFile
from doctr.models import ocr_predictor
from PIL import Image
import cv2
import numpy as np
import os
import matplotlib.pyplot as plt
import json

def crop_to_text_region(image_path, ocr_model):
    
    """
    Crops an image to the smallest bounding box that contains all detected text.
    
    Args:
        image_path (str): Path to the input image.
        ocr_model: OCR model object that processes the image and outputs detected text with coordinates.
    
    Returns:
        PIL.Image.Image: Cropped image containing only the detected text region with a small padding.
    """
    
    # Convert image to a DocumentFile format for OCR processing
    doc = DocumentFile.from_images(image_path)
    result = ocr_model(doc)                  # Run OCR model 

    # List to store bounding boxes of detected words
    boxes = []
    for page in result.pages:
        for block in page.blocks:
            for line in block.lines:
                for word in line.words:
                    boxes.append(word.geometry)

    image = Image.open(image_path)
    if not boxes:                    # If no text was detected, return the original image
        return image

    # Calculate bounding box for all detected words
    min_x = min([box[0][0] for box in boxes])
    min_y = min([box[0][1] for box in boxes])
    max_x = max([box[1][0] for box in boxes])
    max_y = max([box[1][1] for box in boxes])

    # Get image dimensions
    width, height = image.size
    
    # Add a small padding around detected text
    padding = 10
    left = max(int(min_x * width) - padding, 0)
    top = max(int(min_y * height) - padding, 0)
    right = min(int(max_x * width) + padding, width)
    bottom = min(int(max_y * height) + padding, height)
    
    # Crop the image to the text region
    cropped_image = image.crop((left, top, right, bottom))
    return cropped_image


def split_and_zoom(cropped_image, zoom_scale=2.0):
    
    """
    Splits a cropped image horizontally into two overlapping halves,
    then zooms in on each half by a given scale.

    Args:
        cropped_image (PIL.Image.Image): The input image already cropped to the desired region.
        zoom_scale (float): Factor by which to scale (zoom in) each split image.

    Returns:
        list[PIL.Image.Image]: Two zoomed-in image parts.
    """
    
    
    width, height = cropped_image.size      # Get the width and height of the cropped image
    mid = height // 2                       # Find the vertical middle point of the image
    overlap = 20                            # pixels of the two halves will overlap
    
    # Split the image into top and bottom halves with overlap
    parts = [
        cropped_image.crop((0, 0, width, mid + overlap)),
        cropped_image.crop((0, mid - overlap, width, height))
    ]
    
    zoomed_parts = []
    
    # Resize each part to zoom in
    for part in parts:
        new_size = (int(part.width * zoom_scale), int(part.height * zoom_scale))
        zoomed_parts.append(part.resize(new_size))
    
    #for i, img in enumerate(zoomed_parts):
     #img.show()
    return zoomed_parts



def draw_bounding_boxes_on_zoomed_parts(zoomed_parts, ocr_model):
    
    fig, axes = plt.subplots(len(zoomed_parts), 1, figsize=(12, 6 * len(zoomed_parts)))
    if len(zoomed_parts) == 1:
        axes = [axes]

    for i, zoomed_img in enumerate(zoomed_parts):
        temp_path = f"temp_zoomed_{i}.png"
        zoomed_img.save(temp_path)

        doc_img = DocumentFile.from_images(temp_path)
        result_image = ocr_model(doc_img)

        cv_img = cv2.cvtColor(np.array(doc_img[0]), cv2.COLOR_RGB2BGR)
        h, w = cv_img.shape[:2]

        for page in result_image.pages:
            for block in page.blocks:
                for line in block.lines:
                    # Collect word boxes in this line
                    word_boxes = []
                    for word in line.words:
                        (x_min, y_min), (x_max, y_max) = word.geometry
                        x1, y1 = int(x_min * w), int(y_min * h)
                        x2, y2 = int(x_max * w), int(y_max * h)
                        word_boxes.append((x1, y1, x2, y2))
                        # Optional: draw word box
                        cv2.rectangle(cv_img, (x1, y1), (x2, y2), (0, 0, 255), 2)

                    # Compute one bounding box around all word boxes (line box)
                    if word_boxes:
                        x1s, y1s, x2s, y2s = zip(*word_boxes)
                        lx1, ly1 = min(x1s), min(y1s)
                        lx2, ly2 = max(x2s), max(y2s)
                        # Draw thicker line bounding box
                        cv2.rectangle(cv_img, (lx1, ly1), (lx2, ly2), (255, 0, 0), 2)

        rgb_img = cv2.cvtColor(cv_img, cv2.COLOR_BGR2RGB)
        axes[i].imshow(rgb_img)
        axes[i].axis('off')
        axes[i].set_title(f"Zoomed Part {i+1}")
        
        
        os.remove(temp_path)

    plt.tight_layout()
    plt.show()


def save_ocr_text(file_path, output_folder, image_text):
    base_name = os.path.splitext(os.path.basename(file_path))[0]
    txt_filename = base_name + ".txt"
    txt_output = os.path.join(output_folder, txt_filename)

    with open(txt_output, "w", encoding="utf-8") as f:
        f.write(image_text)
    print(f"💾 Saved to {txt_output}")

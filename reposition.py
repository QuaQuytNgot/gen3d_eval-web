import PIL
# import opencv
import shutil
import os

dest_folder = "/home/thaoanh/Documents/workspace/eval_3dgen/eval_3d_app/public/models"
src_folder = "/home/thaoanh/Documents/workspace/eval_3dgen/data/output/" 

for obj in os.listdir(src_folder):
    sub_folder = os.path.join(src_folder,obj)
    glb_file = os.path.join(sub_folder, f"{obj}.glb")
    # breakpoint()
    shutil.copy(glb_file,dest_folder)
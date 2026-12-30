"""Rectify a frame from a local desk video. Run from the repository root."""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument('video')
parser.add_argument('--seconds', type=float, default=0)
parser.add_argument('--corners', type=float, nargs=8, help='TL TR BR BL in source pixels')
args = parser.parse_args()
out = Path('local')
out.mkdir(exist_ok=True)
video = cv2.VideoCapture(args.video)
video.set(cv2.CAP_PROP_POS_MSEC, args.seconds * 1000)
ok, frame = video.read()
video.release()
if not ok:
    raise SystemExit('Cannot decode frame. Check the timestamp or convert to H.264 MP4.')
if not args.corners:
    if not cv2.imwrite(str(out / 'preview.jpg'), frame):
        raise SystemExit('Could not save preview')
    print('Inspect local/preview.jpg and rerun with --corners')
else:
    src = np.float32(args.corners).reshape(4, 2)
    if not cv2.isContourConvex(src) or cv2.contourArea(src, oriented=True) <= 1:
        raise SystemExit('Use clockwise corners starting at top left')
    target = np.float32([[0, 0], [1159, 0], [1159, 729], [0, 729]])
    desk = cv2.warpPerspective(frame, cv2.getPerspectiveTransform(src, target), (1160, 730))
    if not cv2.imwrite(str(out / 'desk.jpg'), desk):
        raise SystemExit('Could not save desk texture')
    layout = out / 'layout.json'
    if not layout.exists():
        layout.write_text(json.dumps({'objects': []}))
    print('Review local/desk.jpg for privacy. Add cover in local/layout.json.')

"""14-Stage GPU Computer Vision Pipeline Contract (Modal / RunPod, torch>=2.6.0)."""
from __future__ import annotations

TORCH_MIN_VERSION = "2.6.0"

CV_STAGES = [
    (1, "shot_boundary_detection", "TransNetV2 / PySceneDetect"),
    (2, "camera_shot_classification", "wide_game | close_up | replay | graphics | crowd"),
    (3, "pitch_keypoint_detection", "TVCalib + 4-pt manual fallback"),
    (4, "homography_stabilization", "Temporal Savitzky-Golay filter (<1.5m RMSE)"),
    (5, "scoreboard_clock_ocr", "Period + match clock sync"),
    (6, "player_and_ref_detection", "YOLO11-x fine-tuned (mAP@0.5 >= 0.93)"),
    (7, "high_res_ball_detection", "Tiled 1280px small-object ball detector"),
    (8, "multi_object_tracking", "ByteTrack / BoT-SORT (IDF1 >= 0.70)"),
    (9, "reid_appearance_embedding", "OSNet x1.0 512-dim ReID vectors"),
    (10, "kit_color_clustering", "Home / Away / GK / Ref CIELAB clustering"),
    (11, "jersey_number_ocr", "Track-level temporal voting + lineup prior"),
    (12, "pitch_projection_105x68", "Normalized metric coordinates + velocity"),
    (13, "mvp_event_extraction", "pass, shot, tackle, interception, clearance, duel, corner, free_kick"),
    (14, "confidence_scoring_and_qa", "Route <0.70 unconfirmed to Analyst QA Console"),
]

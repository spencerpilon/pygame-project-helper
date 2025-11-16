"""Helper module for loading game settings from game_settings.json and initializing Pygame window."""

import json
import os
from pathlib import Path


def load_settings():
    """
    Load game settings from game_settings.json in the current working directory.
    
    Returns:
        dict: Dictionary with 'width', 'height', and 'fullscreen' keys.
              Defaults to width=800, height=600, fullscreen=False if file is missing or invalid.
    """
    default_settings = {
        "width": 800,
        "height": 600,
        "fullscreen": False
    }
    
    settings_file = Path("game_settings.json")
    
    if not settings_file.exists():
        return default_settings
    
    try:
        with open(settings_file, "r") as f:
            settings = json.load(f)
        
        # Ensure all required fields exist with defaults
        result = {
            "width": settings.get("width", default_settings["width"]),
            "height": settings.get("height", default_settings["height"]),
            "fullscreen": settings.get("fullscreen", default_settings["fullscreen"])
        }
        
        # Validate types
        try:
            result["width"] = int(result["width"])
            result["height"] = int(result["height"])
            result["fullscreen"] = bool(result["fullscreen"])
        except (ValueError, TypeError):
            return default_settings
        
        # Validate positive dimensions
        if result["width"] < 1 or result["height"] < 1:
            return default_settings
        
        return result
        
    except (json.JSONDecodeError, IOError, OSError):
        return default_settings


def init_window(settings):
    """
    Initialize Pygame window using the provided settings.
    
    Args:
        settings (dict): Dictionary with 'width', 'height', and 'fullscreen' keys.
    
    Returns:
        pygame.Surface: The created display surface.
    """
    import pygame
    
    width = settings["width"]
    height = settings["height"]
    fullscreen = settings["fullscreen"]
    
    if fullscreen:
        flags = pygame.FULLSCREEN
    else:
        flags = 0
    
    return pygame.display.set_mode((width, height), flags)


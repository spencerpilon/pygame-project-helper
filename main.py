"""Example Pygame main.py that uses game_settings.json for window configuration."""

import pygame  # pyright: ignore[reportMissingImports]
from pygame_settings import load_settings, init_window  # pyright: ignore[reportMissingImports]

# Initialize Pygame
pygame.init()

# Load settings from game_settings.json
settings = load_settings()

# Create window using settings
screen = init_window(settings)
pygame.display.set_caption("Pygame Game")

# Game loop
running = True
clock = pygame.time.Clock()

while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False

    # Clear screen
    screen.fill((0, 0, 0))

    # Draw something simple to verify it's working
    font = pygame.font.Font(None, 36)
    text = font.render(
        f"Window: {settings['width']}x{settings['height']}", True, (255, 255, 255)
    )
    text_rect = text.get_rect(center=(settings["width"] // 2, settings["height"] // 2))
    screen.blit(text, text_rect)

    pygame.display.flip()
    clock.tick(60)

pygame.quit()

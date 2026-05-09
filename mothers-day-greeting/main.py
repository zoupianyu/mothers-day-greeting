import pygame 
import random 
import math 
 
pygame.init() 
WIDTH, HEIGHT = 800, 700 
screen = pygame.display.set_mode((WIDTH, HEIGHT)) 
pygame.display.set_caption("粉紫炫彩玫瑰") 
clock = pygame.time.Clock() 
 
PINK_PURPLE = [ 
    (234, 128, 176),  # #ea80b0 
    (255, 105, 180),  # #ff69b4 
    (147, 112, 219),  # #9370db 
    (255, 182, 193),  # #ffb6c1 
    (224, 163, 213)   # #e0a3d5 
] 
 
class HeartParticle: 
    def __init__(self, x, y): 
        self.x = x 
        self.y = y 
        self.vx = random.uniform(-2, 2) 
        self.vy = random.uniform(-3, -1) 
        self.size = random.randint(3, 6) 
        self.color = random.choice(PINK_PURPLE) 
        self.alpha = 255 
        self.life = 100 
 
    def update(self): 
        self.x += self.vx 
        self.y += self.vy 
        self.vy += 0.05 
        self.alpha -= 2.5 
        self.life -= 1 
        return self.life > 0 
 
    def draw(self, surface): 
        surf = pygame.Surface((self.size*4, self.size*4), pygame.SRCALPHA) 
        t = 0 
        while t < 2 * math.pi: 
            x = 16 * math.pow(math.sin(t), 3) 
            y = -(13 * math.cos(t) - 5 * math.cos(2*t) - 2 * math.cos(3*t) - math.cos(4*t)) 
            x = x * self.size/10 + self.size*2 
            y = y * self.size/10 + self.size*2 
            pygame.draw.circle(surf, (*self.color, self.alpha), (int(x), int(y)), 1) 
            t += 0.1 
        surface.blit(surf, (self.x - self.size*2, self.y - self.size*2)) 
 
class RoseParticle: 
    def __init__(self, center_x, center_y): 
        self.center_x = center_x 
        self.center_y = center_y 
        self.t = random.uniform(0, 2 * math.pi) 
        self.scale = random.randint(80, 150) 
        self.color = random.choice(PINK_PURPLE) 
        self.alpha = random.randint(100, 255) 
        self.vx = random.uniform(-0.5, 0.5) 
        self.vy = random.uniform(-0.5, 0.5) 
        self.life = 200 
 
    def update(self): 
        self.x = self.center_x + self.scale * 16 * math.pow(math.sin(self.t), 3) 
        self.y = self.center_y - self.scale * (13 * math.cos(self.t) - 5 * math.cos(2*self.t) - 2 * math.cos(3*self.t) - math.cos(4*self.t)) 
        self.x += self.vx 
        self.y += self.vy 
        self.alpha -= 1 
        self.life -= 1 
        return self.life > 0 
 
    def draw(self, surface): 
        surf = pygame.Surface((8, 8), pygame.SRCALPHA) 
        pygame.draw.circle(surf, (*self.color, self.alpha), (4, 4), 3) 
        surface.blit(surf, (self.x - 4, self.y - 4)) 
 
rose_particles = [] 
heart_particles = [] 
rose_center_x, rose_center_y = WIDTH//2, HEIGHT//2 
running = True 
 
while running: 
    screen.fill((0, 0, 0, 10), special_flags=pygame.BLEND_RGBA_MULT) 
 
    for event in pygame.event.get(): 
        if event.type == pygame.QUIT: 
            running = False 
 
    if len(rose_particles) < 500: 
        for _ in range(5): 
            rose_particles.append(RoseParticle(rose_center_x, rose_center_y)) 
 
    if random.random() < 0.1 and len(heart_particles) < 100: 
        heart_particles.append(HeartParticle(rose_center_x + random.randint(-100, 100), rose_center_y + random.randint(-100, 100))) 
 
    rose_particles = [p for p in rose_particles if p.update()] 
    heart_particles = [p for p in heart_particles if p.update()] 
 
    for p in rose_particles: 
        p.draw(screen) 
    for p in heart_particles: 
        p.draw(screen) 
 
    font = pygame.font.SysFont("微软雅黑", 36, bold=True) 
    text = font.render("妈妈，母亲节快乐 ❤️", True, (255, 182, 193)) 
    text_rect = text.get_rect(center=(WIDTH//2, HEIGHT - 100)) 
    for i in range(3): 
        glow = font.render("妈妈，母亲节快乐 ❤️", True, (255, 105, 180, 100 - i*30)) 
        glow_rect = glow.get_rect(center=(WIDTH//2 + i, HEIGHT - 100 + i)) 
        screen.blit(glow, glow_rect) 
    screen.blit(text, text_rect) 
 
    pygame.display.flip() 
    clock.tick(60) 
 
pygame.quit()
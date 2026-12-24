export function aabbOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

/**
 * Move horizontally and push out of solid walls.
 * player.aabb is { x, y, w, h } with y = feet − height.
 */
export function resolveHorizontal(player, world, dx) {
    player.x += dx;
    for (const wall of world.walls) {
        const box = player.aabb;
        if (aabbOverlap(box, wall)) {
            if (dx > 0) {
                player.x = wall.x - player.width / 2;
            } else if (dx < 0) {
                player.x = wall.x + wall.w + player.width / 2;
            }
            player.vx = 0;
        }
    }
}

/**
 * Move vertically, land on the ground or one-way platforms from above.
 * Sets player.onGround and zeroes downward velocity on contact.
 */
export function resolveVertical(player, world, dy) {
    const prevY = player.y; // feet y before this step
    player.y += dy;
    player.onGround = false;

    // Ground plane
    if (player.y >= world.groundY) {
        player.y = world.groundY;
        if (player.vy > 0) player.vy = 0;
        player.onGround = true;
    }

    // One-way platforms (only collide when descending through the top)
    if (dy >= 0) {
        for (const plat of world.platforms) {
            const crossedTop = prevY <= plat.y + 2 && player.y >= plat.y;
            const horizontalOverlap =
                player.x + player.width / 2 > plat.x &&
                player.x - player.width / 2 < plat.x + plat.w;
            if (crossedTop && horizontalOverlap) {
                player.y = plat.y;
                player.vy = 0;
                player.onGround = true;
            }
        }
    }
}
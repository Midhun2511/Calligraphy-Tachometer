/**
 * Axis-separated AABB collision resolution against an array of solid rects.
 * Player's aabb: {x, y, w, h} where y is the top of the box.
 * Adjusts player.x / player.y (feet) and sets onGround.
 */

function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function resolveHorizontal(player, world, dx) {
    player.x += dx;
    const box = player.aabb;
    for (const solid of world.solids) {
        if (overlaps(box, solid)) {
            if (dx > 0) {
                player.x = solid.x - player.width / 2;
            } else if (dx < 0) {
                player.x = solid.x + solid.w + player.width / 2;
            }
            player.vx = 0;
            break;
        }
    }
}

export function resolveVertical(player, world, dy) {
    player.y += dy;
    player.onGround = false;
    const box = player.aabb;
    for (const solid of world.solids) {
        if (overlaps(box, solid)) {
            if (dy > 0) {
                player.y = solid.y;
                player.vy = 0;
                player.onGround = true;
            } else if (dy < 0) {
                player.y = solid.y + solid.h + player.height;
                player.vy = 0;
            }
            break;
        }
    }
}
#import <Cocoa/Cocoa.h>

// Only the player's own view, while the user has selected drag-to-aim.
// The local handler returns every event unchanged. Never read global input.
static id dragHandler;
static __weak NSWindow *origin;
static NSPoint previous;
static float turnX, turnY;

void SkyportDragEnable(int enabled) {
    if (dragHandler) {
        [NSEvent removeMonitor:dragHandler];
        dragHandler = nil;
    }
    origin = nil;
    turnX = turnY = 0;
    if (!enabled) return;
    NSEventMask mask = NSEventMaskLeftMouseDown | NSEventMaskLeftMouseDragged | NSEventMaskLeftMouseUp;
    dragHandler = [NSEvent addLocalMonitorForEventsMatchingMask:mask handler:^NSEvent *(NSEvent *event) {
        NSWindow *window = event.window;
        NSView *view = window.contentView;
        if (!view || !window.isKeyWindow || !window.isVisible) {
            origin = nil;
            return event;
        }
        NSPoint point = [view convertPoint:event.locationInWindow fromView:nil];
        NSRect rect = view.bounds;
        if (event.type == NSEventTypeLeftMouseDown) {
            origin = NSPointInRect(point,rect) ? window : nil;
            previous = point;
        } else if (event.type == NSEventTypeLeftMouseUp) {
            origin = nil;
        } else if (origin == window && rect.size.width > 0 && rect.size.height > 0) {
            if (NSPointInRect(point,rect) && NSPointInRect(previous,rect)) {
                turnX += (point.x - previous.x) / rect.size.width;
                turnY += (point.y - previous.y) * (view.isFlipped ? 1 : -1) / rect.size.height;
            }
            previous = point;
        }
        return event;
    }];
}

void SkyportDragTake(float *x,float *y) {
    *x = turnX;
    *y = turnY;
    turnX = turnY = 0;
}

#import <Cocoa/Cocoa.h>

// Local coordinates for Unity menus and optional drag-to-aim in the player view.
// The local handler returns every event unchanged. Never read global input.
static id dragHandler;
static __weak NSWindow *origin;
static NSPoint previous;
static float turnX, turnY;

// Keep the two endpoints separate when a press and release arrive together.
static NSPoint endpoints[2];
static BOOL pending[2];

int SkyportMenuPoint(int release, float *x, float *y) {
    int i = release ? 1 : 0;
    if (!pending[i]) return 0;
    pending[i] = NO;
    *x = endpoints[i].x;
    *y = endpoints[i].y;
    return 1;
}

void SkyportDragEnable(int mode) {
    if (dragHandler) {
        [NSEvent removeMonitor:dragHandler];
        dragHandler = nil;
    }
    origin = nil;
    turnX = turnY = 0;
    pending[0] = pending[1] = NO;
    if (!mode) return;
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
        if (mode == 2) {
            if (event.type == NSEventTypeLeftMouseDragged) return event;
            int i = event.type == NSEventTypeLeftMouseUp;
            NSPoint p = NSMakePoint(-1, -1);
            if (NSPointInRect(point,rect) && rect.size.width > 0 && rect.size.height > 0) {
                p.x = (point.x - rect.origin.x) / rect.size.width;
                p.y = (point.y - rect.origin.y) / rect.size.height;
                if (!view.isFlipped) p.y = 1 - p.y;
            }
            endpoints[i] = p;
            pending[i] = YES;
            return event;
        }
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

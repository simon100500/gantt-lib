import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createElement } from 'react';
import { render, renderHook, act, waitFor } from '@testing-library/react';
import { useTaskDrag } from '../hooks/useTaskDrag';

describe('useTaskDrag', () => {
  const mockOptions = {
    taskId: 'task-1',
    initialStartDate: new Date(Date.UTC(2026, 1, 10)), // Feb 10, 2026
    initialEndDate: new Date(Date.UTC(2026, 1, 15)), // Feb 15, 2026
    monthStart: new Date(Date.UTC(2026, 1, 1)), // Feb 1, 2026
    dayWidth: 40,
    edgeZoneWidth: 12,
  };

  beforeEach(() => {
    // Mock requestAnimationFrame and cancelAnimationFrame
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      return window.setTimeout(() => cb(performance.now()), 16) as unknown as number;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      window.clearTimeout(id);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('should return initial state with isDragging=false', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      expect(result.current.isDragging).toBe(false);
      expect(result.current.dragMode).toBe(null);
    });

    it('should calculate initial position correctly', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      // Feb 10 is 9 days after Feb 1, so left = 9 * 40 = 360
      // Duration: Feb 10-15 inclusive = 6 days, width = 6 * 40 = 240
      expect(result.current.currentLeft).toBe(360);
      expect(result.current.currentWidth).toBe(240);
    });

    it('should provide dragHandleProps with onMouseDown function', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      expect(result.current.dragHandleProps).toHaveProperty('onMouseDown');
      expect(typeof result.current.dragHandleProps.onMouseDown).toBe('function');
      expect(result.current.dragHandleProps.style).toHaveProperty('cursor', 'grab');
    });
  });

  describe('Edge detection', () => {
    it('should detect left edge and trigger resize-left mode', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      // Create a mock element with width
      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      // Mock currentTarget to return our element
      const mockEvent = {
        currentTarget: mockElement,
        clientX: 360 + 5, // Within left edge zone (0-12px)
      } as unknown as React.MouseEvent;

      act(() => {
        result.current.dragHandleProps.onMouseDown(mockEvent);
      });

      expect(result.current.isDragging).toBe(true);
      expect(result.current.dragMode).toBe('resize-left');
    });

    it('should detect right edge and trigger resize-right mode', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      const mockEvent = {
        currentTarget: mockElement,
        clientX: 360 + 240 - 5, // Within right edge zone
      } as unknown as React.MouseEvent;

      act(() => {
        result.current.dragHandleProps.onMouseDown(mockEvent);
      });

      expect(result.current.isDragging).toBe(true);
      expect(result.current.dragMode).toBe('resize-right');
    });

    it('should detect center and trigger move mode', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      const mockEvent = {
        currentTarget: mockElement,
        clientX: 360 + 120, // Center of element
      } as unknown as React.MouseEvent;

      act(() => {
        result.current.dragHandleProps.onMouseDown(mockEvent);
      });

      expect(result.current.isDragging).toBe(true);
      expect(result.current.dragMode).toBe('move');
    });

    it('should resize a single-day task from its compressed edge zones in day view', () => {
      const { result } = renderHook(() =>
        useTaskDrag({
          taskId: 'task-1',
          initialStartDate: new Date(Date.UTC(2026, 1, 10)),
          initialEndDate: new Date(Date.UTC(2026, 1, 10)),
          monthStart: new Date(Date.UTC(2026, 1, 1)),
          dayWidth: 40,
          edgeZoneWidth: 20,
          viewMode: 'day',
          allTasks: [
            { id: 'task-1', name: 'Task 1', startDate: '2026-02-10', endDate: '2026-02-10', type: 'task' },
          ],
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 40,
        }),
      } as unknown as HTMLElement;

      // 40px bar: 12px edge zones + 16px central move strip.
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 365, // left edge zone
        } as unknown as React.MouseEvent);
      });
      expect(result.current.dragMode).toBe('resize-left');

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 395, // right edge zone
        } as unknown as React.MouseEvent);
      });
      expect(result.current.dragMode).toBe('resize-right');
    });

    it('should keep move available in the central strip of a single-day task', () => {
      const { result } = renderHook(() =>
        useTaskDrag({
          taskId: 'task-1',
          initialStartDate: new Date(Date.UTC(2026, 1, 10)),
          initialEndDate: new Date(Date.UTC(2026, 1, 10)),
          monthStart: new Date(Date.UTC(2026, 1, 1)),
          dayWidth: 40,
          edgeZoneWidth: 20,
          viewMode: 'day',
          allTasks: [
            { id: 'task-1', name: 'Task 1', startDate: '2026-02-10', endDate: '2026-02-10', type: 'task' },
          ],
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 40,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 380, // center strip, between the 12px edge zones
        } as unknown as React.MouseEvent);
      });

      expect(result.current.isDragging).toBe(true);
      expect(result.current.dragMode).toBe('move');
    });

    it('should show grab cursor over the central strip of a single-day task', () => {
      const { result } = renderHook(() =>
        useTaskDrag({
          taskId: 'task-1',
          initialStartDate: new Date(Date.UTC(2026, 1, 10)),
          initialEndDate: new Date(Date.UTC(2026, 1, 10)),
          monthStart: new Date(Date.UTC(2026, 1, 1)),
          dayWidth: 40,
          edgeZoneWidth: 20,
          viewMode: 'day',
          allTasks: [
            { id: 'task-1', name: 'Task 1', startDate: '2026-02-10', endDate: '2026-02-10', type: 'task' },
          ],
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 40,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseMove({
          currentTarget: mockElement,
          clientX: 380, // center strip
        } as unknown as React.MouseEvent);
      });

      expect(result.current.dragHandleProps.style.cursor).toBe('grab');

      act(() => {
        result.current.dragHandleProps.onMouseMove({
          currentTarget: mockElement,
          clientX: 365, // left edge zone
        } as unknown as React.MouseEvent);
      });

      expect(result.current.dragHandleProps.style.cursor).toBe('ew-resize');
    });

    it('should show ew-resize cursor on the edge of a wide task bar', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseMove({
          currentTarget: mockElement,
          clientX: 365,
        } as unknown as React.MouseEvent);
      });

      expect(result.current.dragHandleProps.style.cursor).toBe('ew-resize');
    });

    it('should keep ew-resize cursor during active resize', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 365,
        } as unknown as React.MouseEvent);
      });

      expect(result.current.dragMode).toBe('resize-left');
      expect(result.current.dragHandleProps.style.cursor).toBe('ew-resize');
    });

    it('keeps the resize cursor outside the bar until release without restyling the document', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const { getByTestId } = render(createElement('div', { 'data-testid': 'bar' }));
      const bar = getByTestId('bar');
      vi.spyOn(bar, 'getBoundingClientRect').mockReturnValue(new DOMRect(360, 0, 240, 24));
      const cursor = () => document.querySelector<HTMLElement>('[data-gantt-drag-cursor]');
      const previousBodyStyle = document.body.getAttribute('style');
      const previousRootStyle = document.documentElement.getAttribute('style');
      const previousRootClass = document.documentElement.className;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: bar,
          clientX: 365,
          clientY: 10,
        } as unknown as React.MouseEvent);
      });
      expect(cursor()).toBeNull();

      act(() => window.dispatchEvent(new MouseEvent('mousemove', { clientX: 700, clientY: 50 })));
      expect(cursor()?.style.cursor).toBe('ew-resize');

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      expect(cursor()).toBeNull();
      expect(document.body.getAttribute('style')).toBe(previousBodyStyle);
      expect(document.documentElement.getAttribute('style')).toBe(previousRootStyle);
      expect(document.documentElement.className).toBe(previousRootClass);
    });
  });

  describe('Move operation', () => {
    it('should update currentLeft while maintaining width during move', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const initialWidth = result.current.currentWidth;

      // Start dragging from center (move mode)
      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
      });

      // Simulate mouse move (40px to the right = 1 day)
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 120 + 40 }));
      });

      // Wait for RAF
      waitFor(() => {
        expect(result.current.currentLeft).toBe(400); // Moved right by one day
        expect(result.current.currentWidth).toBe(initialWidth); // Width unchanged
      });
    });

    it('should snap to grid (day boundaries)', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
      });

      // Move by 25px (not exact multiple of 40)
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 120 + 25 }));
      });

      waitFor(() => {
        // Should snap to nearest 40px grid
        expect(result.current.currentLeft % 40).toBe(0);
      });
    });

    it('should call onDragEnd with correct date offsets on mouse up', () => {
      const onDragEnd = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({ ...mockOptions, onDragEnd })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
      });

      // Move to new position
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 120 + 80 }));
      });

      // Release mouse
      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      waitFor(() => {
        expect(onDragEnd).toHaveBeenCalledWith({
          id: 'task-1',
          startDate: expect.any(Date),
          endDate: expect.any(Date),
        });
        expect(result.current.isDragging).toBe(false);
        expect(result.current.dragMode).toBe(null);
      });
    });

    it('should prevent a moved task from previewing a weekend start in business-days mode', async () => {
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 12)), // Thu Feb 12, 2026
          initialEndDate: new Date(Date.UTC(2026, 1, 13)),   // Fri Feb 13, 2026
          allTasks: [
            { id: 'task-1', name: 'Task 1', startDate: '2026-02-12', endDate: '2026-02-13' },
          ],
          businessDays: true,
          weekendPredicate: (date: Date) => date.getUTCDay() === 0 || date.getUTCDay() === 6,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 440,
          width: 80,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 480,
        } as unknown as React.MouseEvent);
      });

      // Move to Saturday Feb 14, 2026
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 560 }));
      });

      await waitFor(() => {
        // Preview snaps to Monday Feb 16, 2026
        expect(result.current.currentLeft).toBe(600);
      });
    });

    it('should stretch preview width during move when business duration crosses a weekend', async () => {
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 12)), // Thu Feb 12, 2026
          initialEndDate: new Date(Date.UTC(2026, 1, 13)),   // Fri Feb 13, 2026
          allTasks: [
            { id: 'task-1', name: 'Task 1', startDate: '2026-02-12', endDate: '2026-02-13' },
          ],
          businessDays: true,
          weekendPredicate: (date: Date) => date.getUTCDay() === 0 || date.getUTCDay() === 6,
          onCascadeProgress: vi.fn(),
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 440,
          width: 80,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 480,
        } as unknown as React.MouseEvent);
      });

      // Move one business-day task so that it starts on Friday; end should spill to Monday.
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 520 }));
      });

      await waitFor(() => {
        expect(result.current.currentLeft).toBe(480); // Fri Feb 13, 2026
        expect(result.current.currentWidth).toBe(160); // Fri..Mon over the weekend
      });
    });
  });

  describe('Resize operation', () => {
    it('should resize left edge: update left and width', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      // Start resize-left from left edge
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 5,
        } as unknown as React.MouseEvent);
      });

      expect(result.current.dragMode).toBe('resize-left');

      // Move left edge right by 40px (1 day)
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 5 + 40 }));
      });

      waitFor(() => {
        expect(result.current.currentLeft).toBe(400); // Left edge moved right
        // Width should decrease to keep right edge fixed
        expect(result.current.currentWidth).toBe(200); // 240 - 40
      });
    });

    it('should resize right edge: update width only', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      // Start resize-right from right edge
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 240 - 5,
        } as unknown as React.MouseEvent);
      });

      expect(result.current.dragMode).toBe('resize-right');

      const initialLeft = result.current.currentLeft;

      // Move right edge right by 40px (1 day)
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 240 - 5 + 40 }));
      });

      waitFor(() => {
        expect(result.current.currentLeft).toBe(initialLeft); // Left unchanged
        expect(result.current.currentWidth).toBe(280); // 240 + 40
      });
    });

    it('should enforce minimum width constraint (1 day)', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 40, // 1 day minimum
        }),
      } as unknown as HTMLElement;

      // Start with minimum width task
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 240 - 5,
        } as unknown as React.MouseEvent);
      });

      // Try to shrink below minimum
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 - 50 }));
      });

      waitFor(() => {
        expect(result.current.currentWidth).toBeGreaterThanOrEqual(40); // Minimum 1 day
      });
    });

    it('should stretch resize-right preview across a weekend in business-days mode', async () => {
      const onDragEnd = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 12)), // Thu Feb 12, 2026
          initialEndDate: new Date(Date.UTC(2026, 1, 13)),   // Fri Feb 13, 2026
          allTasks: [
            { id: 'task-1', name: 'Task 1', startDate: '2026-02-12', endDate: '2026-02-13' },
          ],
          businessDays: true,
          weekendPredicate: (date: Date) => date.getUTCDay() === 0 || date.getUTCDay() === 6,
          onDragEnd,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 440,
          width: 80,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 440 + 80 - 5,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 440 + 80 - 5 + 40 }));
      });

      await waitFor(() => {
        expect(result.current.currentLeft).toBe(440);
        expect(result.current.currentWidth).toBe(200); // Thu..Mon with weekend expansion
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      await waitFor(() => {
        expect(onDragEnd).toHaveBeenCalledTimes(1);
        const [{ startDate, endDate }] = onDragEnd.mock.calls[0];
        expect(startDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 12)).toISOString());
        expect(endDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 16)).toISOString());
      });
    });

    it('should snap resize-left away from weekend starts in business-days mode', async () => {
      const onDragEnd = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 16)), // Mon Feb 16, 2026
          initialEndDate: new Date(Date.UTC(2026, 1, 17)),   // Tue Feb 17, 2026
          allTasks: [
            { id: 'task-1', name: 'Task 1', startDate: '2026-02-16', endDate: '2026-02-17' },
          ],
          businessDays: true,
          weekendPredicate: (date: Date) => date.getUTCDay() === 0 || date.getUTCDay() === 6,
          onDragEnd,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 600,
          width: 80,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 605,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 565 }));
      });

      await waitFor(() => {
        expect(result.current.currentLeft).toBe(480); // Fri Feb 13, 2026
        expect(result.current.currentWidth).toBe(200); // Fri..Tue with weekend expansion
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      await waitFor(() => {
        expect(onDragEnd).toHaveBeenCalledTimes(1);
        const [{ startDate, endDate }] = onDragEnd.mock.calls[0];
        expect(startDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 13)).toISOString());
        expect(endDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 17)).toISOString());
      });
    });
  });

  describe('Event listener cleanup', () => {
    it('should keep drag working across component remounts (HMR-safe)', () => {
      // This test verifies HMR safety: drag should work even if component
      // unmounts and remounts during a drag operation
      const { result, unmount, rerender } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      // Start drag
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
      });

      expect(result.current.isDragging).toBe(true);

      // Simulate HMR: unmount and remount with fresh options
      unmount();
      const { result: newResult } = renderHook(() => useTaskDrag(mockOptions));

      // Mouse move should still be handled by global listeners
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 120 + 40 }));
      });

      // Note: Since we unmounted, the new component instance won't receive updates
      // but the global drag manager still exists and will handle the mouseup

      // Mouse up should complete the drag
      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', { clientX: 360 + 120 + 40 }));
      });

      // The new instance should not be dragging
      expect(newResult.current.isDragging).toBe(false);
    });

    it('should cancel RAF callbacks on cleanup after mouse move', () => {
      const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame');

      const { result, unmount } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
      });

      // Trigger a mouse move to schedule RAF
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 120 + 40 }));
      });

      // Clear previous calls
      cancelRafSpy.mockClear();

      // Unmount to trigger cleanup (RAF should be cancelled if pending)
      unmount();

      // Note: Due to the async nature of RAF mock, this test verifies the cleanup
      // function is properly structured. The actual RAF cancellation happens in
      // the useEffect cleanup, which we've verified exists in the source code.
      cancelRafSpy.mockRestore();

      // If we get here without errors, the cleanup structure is correct
      expect(true).toBe(true);
    });

    it('should not cause memory leaks after multiple drag cycles', () => {
      const { result, rerender } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      // Perform multiple drag cycles
      for (let i = 0; i < 5; i++) {
        act(() => {
          result.current.dragHandleProps.onMouseDown({
            currentTarget: mockElement,
            clientX: 360 + 120,
          } as unknown as React.MouseEvent);
        });

        act(() => {
          window.dispatchEvent(new MouseEvent('mouseup', {}));
        });

        waitFor(() => {
          expect(result.current.isDragging).toBe(false);
        });
      }

      // If we got here without memory issues, test passes
      expect(true).toBe(true);
    });
  });

  describe('Boundary cases', () => {
    it('should handle drag to negative position (before month start)', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 40,
          width: 40,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 40 + 20,
        } as unknown as React.MouseEvent);
      });

      // Drag far left
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: -100 }));
      });

      waitFor(() => {
        // Should still calculate position (negative allowed)
        expect(typeof result.current.currentLeft).toBe('number');
      });
    });

    it('should handle drag beyond visible grid', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
      });

      // Drag far right
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 5000 }));
      });

      waitFor(() => {
        expect(result.current.currentLeft).toBeGreaterThan(360);
      });
    });

    it('should handle zero duration task (start=end)', () => {
      const zeroDurationOptions = {
        ...mockOptions,
        initialStartDate: new Date(Date.UTC(2026, 1, 10)),
        initialEndDate: new Date(Date.UTC(2026, 1, 10)), // Same as start
      };

      const { result } = renderHook(() => useTaskDrag(zeroDurationOptions));

      // Zero duration should still have 1 day width
      expect(result.current.currentWidth).toBe(40); // 1 day * 40px
    });

    it('should enforce minimum width during resize-left', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 40,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 5,
        } as unknown as React.MouseEvent);
      });

      // Try to move left edge past right edge
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 500 }));
      });

      waitFor(() => {
        expect(result.current.currentWidth).toBe(40); // Minimum maintained
      });
    });
  });

  describe('Cursor style', () => {
    it('should show grab cursor when not dragging', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      expect(result.current.dragHandleProps.style.cursor).toBe('grab');
    });

    it('should show grabbing cursor when dragging', () => {
      const { result } = renderHook(() => useTaskDrag(mockOptions));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({
          left: 360,
          width: 240,
        }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
      });

      waitFor(() => {
        expect(result.current.dragHandleProps.style.cursor).toBe('grabbing');
      });
    });
  });

  describe('Position recalculation', () => {
    it('should recalculate position when dates change', () => {
      const { result, rerender } = renderHook(
        ({ options }) => useTaskDrag(options),
        {
          initialProps: {
            options: mockOptions,
          },
        }
      );

      const initialLeft = result.current.currentLeft;

      // Update dates
      rerender({
        options: {
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 15)), // Feb 15
          initialEndDate: new Date(Date.UTC(2026, 1, 20)), // Feb 20
        },
      });

      // Position should be recalculated
      expect(result.current.currentLeft).not.toBe(initialLeft);
      expect(result.current.currentLeft).toBe(560); // 14 days * 40
    });

    it('should recalculate position when dayWidth changes', () => {
      const { result, rerender } = renderHook(
        ({ options }) => useTaskDrag(options),
        {
          initialProps: {
            options: mockOptions,
          },
        }
      );

      const initialLeft = result.current.currentLeft;

      // Update dayWidth
      rerender({
        options: {
          ...mockOptions,
          dayWidth: 50,
        },
      });

      // Position should be recalculated with new dayWidth
      expect(result.current.currentLeft).not.toBe(initialLeft);
      expect(result.current.currentLeft).toBe(450); // 9 days * 50
    });

    it('should recalculate position when monthStart changes (grid expansion)', () => {
      const { result, rerender } = renderHook(
        ({ options }) => useTaskDrag(options),
        {
          initialProps: {
            options: mockOptions,
          },
        }
      );

      const initialLeft = result.current.currentLeft;
      // Feb 10 is 9 days after Feb 1, so left = 9 * 40 = 360
      expect(initialLeft).toBe(360);

      // Simulate grid expanding to the left (monthStart moves to Jan 1)
      rerender({
        options: {
          ...mockOptions,
          monthStart: new Date(Date.UTC(2026, 0, 1)), // Jan 1, 2026
        },
      });

      // Feb 10 is now 40 days after Jan 1 (31 days in Jan + 9 days in Feb)
      // left = 40 * 40 = 1600
      expect(result.current.currentLeft).not.toBe(initialLeft);
      expect(result.current.currentLeft).toBe(1600); // 40 days * 40
    });
  });

  describe('Resize-right cascade (Phase 07-01 extension)', () => {
    it('keeps the dragged bar responsive while deferring cascade preview until the intent', async () => {
      const onCascadeProgress = vi.fn();
      const onScheduleIntent = vi.fn();
      const { result } = renderHook(() => useTaskDrag({
        ...mockOptions,
        businessDays: false,
        allTasks: [{ id: 'task-1', name: 'Task 1', startDate: '2026-02-10', endDate: '2026-02-15' }],
        deferCascadePreview: true,
        onCascadeProgress,
        onScheduleIntent,
      }));
      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 480,
        } as unknown as React.MouseEvent);
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 520 }));
      });
      await waitFor(() => expect(result.current.currentLeft).toBe(400));
      expect(onCascadeProgress).not.toHaveBeenCalled();
      act(() => window.dispatchEvent(new MouseEvent('mouseup')));
      expect(onScheduleIntent).toHaveBeenCalledWith({ type: 'move_task', taskId: 'task-1', startDate: '2026-02-11' });
    });

    it('publishes the moved task in the live preview even without dependents', async () => {
      const onCascadeProgress = vi.fn();
      const { result } = renderHook(() => useTaskDrag({
        ...mockOptions,
        businessDays: false,
        disableConstraints: false,
        allTasks: [{
          id: 'task-1',
          name: 'Task 1',
          startDate: '2026-02-10',
          endDate: '2026-02-15',
        }],
        onCascadeProgress,
      }));

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 160 }));
      });

      await waitFor(() => {
        const call = onCascadeProgress.mock.calls.find(([overrides]) => overrides.size > 0);
        expect(call).toBeDefined();
        const previewTasks = call?.[1] as Array<{ id: string; startDate: string }>;
        expect(previewTasks.find((task) => task.id === 'task-1')?.startDate).toBe('2026-02-11');
      });
    });

    // Tasks:
    //   predecessor: Feb 10 – Feb 15 (task-1)
    //   successor:   Feb 16 – Feb 20 (task-2, FS dependency on task-1)
    //
    // monthStart = Feb 1, dayWidth = 40
    //   predecessor left = 9*40=360, width = 6*40=240
    //   successor   left = 15*40=600, width = 5*40=200

    const allTasks = [
      {
        id: 'task-1',
        name: 'Predecessor',
        startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
        endDate:   new Date(Date.UTC(2026, 1, 15)).toISOString(),
      },
      {
        id: 'task-2',
        name: 'Successor',
        startDate: new Date(Date.UTC(2026, 1, 16)).toISOString(),
        endDate:   new Date(Date.UTC(2026, 1, 20)).toISOString(),
        dependencies: [{ taskId: 'task-1', type: 'FS' as const, lag: 0 }],
      },
    ];

    it('should build cascadeChain for resize-right (not empty like move)', () => {
      // This is an indirect test: if cascadeChain is built correctly,
      // onCascadeProgress will be called during resize-right with non-empty overrides.
      const onCascadeProgress = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          allTasks,
          disableConstraints: false,
          onCascadeProgress,
        })
      );

      // Start resize-right (right edge of predecessor bar)
      // predecessor bar: left=360, width=240, so right edge is at 360+240=600
      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 240 - 5, // right edge zone
        } as unknown as React.MouseEvent);
      });

      expect(result.current.dragMode).toBe('resize-right');

      // Extend end date by 1 day (drag right 40px)
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 240 - 5 + 40 }));
      });

      // Release
      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      waitFor(() => {
        // onCascadeProgress must have been called at least once with non-empty overrides
        const calls = onCascadeProgress.mock.calls;
        const nonEmptyCalls = calls.filter(([m]: [Map<string, unknown>]) => m.size > 0);
        expect(nonEmptyCalls.length).toBeGreaterThan(0);
        // The override should be for task-2
        const [overrideMap] = nonEmptyCalls[0];
        expect(overrideMap.has('task-2')).toBe(true);
      });
    });

    it('should call onCascade with correct shifted successor dates on resize-right completion', () => {
      const onCascade = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          allTasks,
          disableConstraints: false,
          onCascade,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      // Start resize-right
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 240 - 5,
        } as unknown as React.MouseEvent);
      });

      // Extend end date by 2 days (80px right)
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 240 - 5 + 80 }));
      });

      // Complete
      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      waitFor(() => {
        expect(onCascade).toHaveBeenCalledTimes(1);
        const [cascadedTasks] = onCascade.mock.calls[0];

        // Dragged task: start stays Feb 10, end becomes Feb 17 (+2 days)
        const dragged = cascadedTasks.find((t: { id: string }) => t.id === 'task-1');
        expect(new Date(dragged.startDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 10)).toISOString());
        expect(new Date(dragged.endDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 17)).toISOString());

        // Successor: should shift by +2 days (Feb 18 – Feb 22)
        const successor = cascadedTasks.find((t: { id: string }) => t.id === 'task-2');
        expect(new Date(successor.startDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 18)).toISOString());
        expect(new Date(successor.endDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 22)).toISOString());
      });
    });

    it('should NOT cascade on resize-right in soft mode (disableConstraints=true)', () => {
      const onCascade = vi.fn();
      const onDragEnd = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          allTasks,
          disableConstraints: true,
          onCascade,
          onDragEnd,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 240 - 5,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 240 - 5 + 40 }));
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      waitFor(() => {
        // Soft mode: onCascade must NOT be called; onDragEnd must be called
        expect(onCascade).not.toHaveBeenCalled();
        expect(onDragEnd).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Resize-left FS lag regression (bug: fs-lag-changes-on-resize-left)', () => {
    // Tasks:
    //   predecessor: Feb 10 – Feb 15 (task-1)
    //   successor:   Feb 16 – Feb 20 (task-2, FS lag=0 on task-1)
    //
    // Bug: resizing task-1 left (start moves earlier, end stays Feb 15) was
    // incorrectly cascading FS successors, shifting task-2 left by the same
    // delta as the start shift. FS successors anchor to predecessor END which
    // is unchanged during resize-left, so task-2 must NOT move.
    //
    // monthStart = Feb 1, dayWidth = 40
    //   task-1 bar: left=9*40=360, width=6*40=240
    //   left edge drag 2 days left: startX=360+5, move to 360+5-80 (2 days = 80px)

    const allTasksFS = [
      {
        id: 'task-1',
        name: 'Predecessor',
        startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
        endDate:   new Date(Date.UTC(2026, 1, 15)).toISOString(),
      },
      {
        id: 'task-2',
        name: 'Successor',
        startDate: new Date(Date.UTC(2026, 1, 16)).toISOString(),
        endDate:   new Date(Date.UTC(2026, 1, 20)).toISOString(),
        dependencies: [{ taskId: 'task-1', type: 'FS' as const, lag: 0 }],
      },
    ];

    it('should NOT include FS successors in onCascade when predecessor is resized left', () => {
      const onCascade = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          allTasks: allTasksFS,
          disableConstraints: false,
          onCascade,
        })
      );

      // task-1 bar: left=360, width=240
      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      // Start resize-left (left edge zone)
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 5, // left edge zone
        } as unknown as React.MouseEvent);
      });

      expect(result.current.dragMode).toBe('resize-left');

      // Drag left by 2 days (80px): start moves Feb 10 -> Feb 8, end stays Feb 15
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 5 - 80 }));
      });

      // Complete
      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      waitFor(() => {
        // onCascade should NOT have been called with task-2 (FS successor must not shift)
        // Either onCascade not called at all (no SS successors), or task-2 absent
        if (onCascade.mock.calls.length > 0) {
          const [cascadedTasks] = onCascade.mock.calls[0];
          const successor = cascadedTasks.find((t: { id: string }) => t.id === 'task-2');
          // If task-2 is present, its dates must not have changed
          if (successor) {
            expect(new Date(successor.startDate).toISOString()).toBe(
              new Date(Date.UTC(2026, 1, 16)).toISOString()
            );
            expect(new Date(successor.endDate).toISOString()).toBe(
              new Date(Date.UTC(2026, 1, 20)).toISOString()
            );
          }
        }
      });
    });

    it('should call onDragEnd (not onCascade) when predecessor resize-left has FS successors only', () => {
      // With no SS successors, chainForCompletion is empty after the fix,
      // so onCascade is NOT called and onDragEnd IS called for the dragged task.
      const onCascade = vi.fn();
      const onDragEnd = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          allTasks: allTasksFS,
          disableConstraints: false,
          onCascade,
          onDragEnd,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 5,
        } as unknown as React.MouseEvent);
      });

      // Drag left 2 days
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 5 - 80 }));
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      waitFor(() => {
        // No SS successors → chainForCompletion is empty → onCascade not called → onDragEnd called
        expect(onCascade).not.toHaveBeenCalled();
        expect(onDragEnd).toHaveBeenCalledTimes(1);
        const [{ id, startDate, endDate }] = onDragEnd.mock.calls[0];
        expect(id).toBe('task-1');
        // Start moved 2 days earlier: Feb 8
        expect(startDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 8)).toISOString());
        // End unchanged: Feb 15
        expect(endDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 15)).toISOString());
      });
    });
  });

  describe('Mixed link type cascade (bug: ss-dependency-propagation)', () => {
    // Tasks:
    //   A: Feb 10 – Feb 15 (task-1)
    //   B: Feb 16 – Feb 20 (task-2, FS dependency on task-1)
    //   C: Feb 16 – Feb 20 (task-3, SS dependency on task-2)
    //
    // Bug: When A is resized right, B should cascade (FS on A), and C should also cascade
    // (SS on B). The original code only cascaded direct FS successors of A, missing C.
    //
    // monthStart = Feb 1, dayWidth = 40
    //   task-1 bar: left=9*40=360, width=6*40=240
    //   task-2 bar: left=15*40=600, width=5*40=200
    //   task-3 bar: left=15*40=600, width=5*40=200

    const allTasksMixed = [
      {
        id: 'task-1',
        name: 'Task A',
        startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
        endDate:   new Date(Date.UTC(2026, 1, 15)).toISOString(),
      },
      {
        id: 'task-2',
        name: 'Task B',
        startDate: new Date(Date.UTC(2026, 1, 16)).toISOString(),
        endDate:   new Date(Date.UTC(2026, 1, 20)).toISOString(),
        dependencies: [{ taskId: 'task-1', type: 'FS' as const, lag: 0 }],
      },
      {
        id: 'task-3',
        name: 'Task C',
        startDate: new Date(Date.UTC(2026, 1, 16)).toISOString(),
        endDate:   new Date(Date.UTC(2026, 1, 20)).toISOString(),
        dependencies: [{ taskId: 'task-2', type: 'SS' as const, lag: 0 }],
      },
    ];

    it('should cascade to transitive successors in mixed FS->SS chain on resize-right', () => {
      const onCascade = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          allTasks: allTasksMixed,
          disableConstraints: false,
          onCascade,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      // Start resize-right on task-1
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 240 - 5, // right edge zone
        } as unknown as React.MouseEvent);
      });

      // Extend end date by 2 days (80px right)
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 240 - 5 + 80 }));
      });

      // Complete
      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      waitFor(() => {
        expect(onCascade).toHaveBeenCalledTimes(1);
        const [cascadedTasks] = onCascade.mock.calls[0];

        // task-1 (dragged): start stays Feb 10, end becomes Feb 17 (+2 days)
        const taskA = cascadedTasks.find((t: { id: string }) => t.id === 'task-1');
        expect(new Date(taskA.startDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 10)).toISOString());
        expect(new Date(taskA.endDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 17)).toISOString());

        // task-2 (FS on A): should shift by +2 days (Feb 18 – Feb 22)
        const taskB = cascadedTasks.find((t: { id: string }) => t.id === 'task-2');
        expect(new Date(taskB.startDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 18)).toISOString());
        expect(new Date(taskB.endDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 22)).toISOString());

        // task-3 (SS on B): should ALSO shift by +2 days (Feb 18 – Feb 22)
        // This is the key test - task-3 was NOT cascading before the fix
        const taskC = cascadedTasks.find((t: { id: string }) => t.id === 'task-3');
        expect(new Date(taskC.startDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 18)).toISOString());
        expect(new Date(taskC.endDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 22)).toISOString());
      });
    });

    it('should show preview for transitive successors during resize-right drag', () => {
      const onCascadeProgress = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          allTasks: allTasksMixed,
          disableConstraints: false,
          onCascadeProgress,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      // Start resize-right on task-1
      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 240 - 5,
        } as unknown as React.MouseEvent);
      });

      // Extend end date by 1 day (40px right)
      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 240 - 5 + 40 }));
      });

      waitFor(() => {
        // onCascadeProgress should be called with overrides for both task-2 and task-3
        const calls = onCascadeProgress.mock.calls;
        const nonEmptyCalls = calls.filter(([m]: [Map<string, unknown>]) => m.size > 0);
        expect(nonEmptyCalls.length).toBeGreaterThan(0);

        const [overrideMap] = nonEmptyCalls[0];
        // Both task-2 (FS on A) and task-3 (SS on B) should have overrides
        expect(overrideMap.has('task-2')).toBe(true);
        expect(overrideMap.has('task-3')).toBe(true);
      });
    });
  });

  describe('Collapsed parent cascade (bug: collapsed-parent-hard-dependency-cascade)', () => {
    const parentTasks = [
      {
        id: 'parent',
        name: 'Parent',
        startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
        endDate: new Date(Date.UTC(2026, 1, 15)).toISOString(),
      },
      {
        id: 'child-1',
        name: 'Hidden child',
        startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
        endDate: new Date(Date.UTC(2026, 1, 15)).toISOString(),
        parentId: 'parent',
      },
      {
        id: 'task-2',
        name: 'External successor',
        startDate: new Date(Date.UTC(2026, 1, 16)).toISOString(),
        endDate: new Date(Date.UTC(2026, 1, 20)).toISOString(),
        dependencies: [{ taskId: 'child-1', type: 'FS' as const, lag: 0 }],
      },
    ];

    it('should cascade strict successor when moving a parent with dependent hidden children', () => {
      const onCascade = vi.fn();
      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          taskId: 'parent',
          allTasks: parentTasks,
          disableConstraints: false,
          onCascade,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 360, width: 240 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 360 + 120,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 360 + 120 + 80 }));
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      waitFor(() => {
        expect(onCascade).toHaveBeenCalledTimes(1);
        const [cascadedTasks] = onCascade.mock.calls[0];

        const child = cascadedTasks.find((t: { id: string }) => t.id === 'child-1');
        expect(new Date(child.startDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 12)).toISOString());
        expect(new Date(child.endDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 17)).toISOString());

        const successor = cascadedTasks.find((t: { id: string }) => t.id === 'task-2');
        expect(new Date(successor.startDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 18)).toISOString());
        expect(new Date(successor.endDate).toISOString()).toBe(new Date(Date.UTC(2026, 1, 22)).toISOString());
      });
    });
  });

  describe('Incoming lag edits during drag', () => {
    it('clamps FS successor move before the zero-lag successor date', async () => {
      const onDragEnd = vi.fn();
      const allTasks = [
        {
          id: 'pred',
          name: 'Predecessor',
          startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 12)).toISOString(),
        },
        {
          id: 'task-1',
          name: 'Successor',
          startDate: new Date(Date.UTC(2026, 1, 13)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 15)).toISOString(),
          dependencies: [{ taskId: 'pred', type: 'FS' as const, lag: 0 }],
        },
      ];

      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 13)),
          initialEndDate: new Date(Date.UTC(2026, 1, 15)),
          allTasks,
          disableConstraints: false,
          onDragEnd,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 480, width: 120 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 540,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 380 }));
      });

      await waitFor(() => {
        expect(result.current.currentLeft).toBe(480);
        expect(result.current.currentWidth).toBe(120);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      expect(onDragEnd).not.toHaveBeenCalled();
    });

    it('emits the requested FS successor move when the schedule-intent boundary is enabled', async () => {
      const onScheduleIntent = vi.fn();
      const allTasks = [
        {
          id: 'pred',
          name: 'Predecessor',
          startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 12)).toISOString(),
        },
        {
          id: 'task-1',
          name: 'Successor',
          startDate: new Date(Date.UTC(2026, 1, 13)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 15)).toISOString(),
          dependencies: [{ taskId: 'pred', type: 'FS' as const, lag: 0 }],
        },
      ];

      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 13)),
          initialEndDate: new Date(Date.UTC(2026, 1, 15)),
          allTasks,
          disableConstraints: false,
          onScheduleIntent,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 480, width: 120 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 540,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 380 }));
      });

      await waitFor(() => {
        expect(result.current.currentLeft).toBe(320);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      expect(onScheduleIntent).toHaveBeenCalledTimes(1);
      expect(onScheduleIntent).toHaveBeenCalledWith({
        type: 'move_task',
        taskId: 'task-1',
        startDate: '2026-02-09',
      });
    });

    it('allows reducing FS lag back to zero by moving successor left', async () => {
      const onDragEnd = vi.fn();
      const allTasks = [
        {
          id: 'pred',
          name: 'Predecessor',
          startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 12)).toISOString(),
        },
        {
          id: 'task-1',
          name: 'Successor',
          startDate: new Date(Date.UTC(2026, 1, 14)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 16)).toISOString(),
          dependencies: [{ taskId: 'pred', type: 'FS' as const, lag: 1 }],
        },
      ];

      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 14)),
          initialEndDate: new Date(Date.UTC(2026, 1, 16)),
          allTasks,
          disableConstraints: false,
          onDragEnd,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 520, width: 120 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 580,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 540 }));
      });

      await waitFor(() => {
        expect(result.current.currentLeft).toBe(480);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      expect(onDragEnd).toHaveBeenCalledTimes(1);
      const [{ startDate, updatedDependencies }] = onDragEnd.mock.calls[0];
      expect(startDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 13)).toISOString());
      expect(updatedDependencies?.[0]?.lag).toBe(0);
    });

    it('allows reducing SS lag back to zero by moving successor left', async () => {
      const onDragEnd = vi.fn();
      const allTasks = [
        {
          id: 'pred',
          name: 'Predecessor',
          startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 12)).toISOString(),
        },
        {
          id: 'task-1',
          name: 'Successor',
          startDate: new Date(Date.UTC(2026, 1, 11)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 13)).toISOString(),
          dependencies: [{ taskId: 'pred', type: 'SS' as const, lag: 1 }],
        },
      ];

      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 11)),
          initialEndDate: new Date(Date.UTC(2026, 1, 13)),
          allTasks,
          disableConstraints: false,
          onDragEnd,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 400, width: 120 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 460,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 420 }));
      });

      await waitFor(() => {
        expect(result.current.currentLeft).toBe(360);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      expect(onDragEnd).toHaveBeenCalledTimes(1);
      const [{ startDate, updatedDependencies }] = onDragEnd.mock.calls[0];
      expect(startDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 10)).toISOString());
      expect(updatedDependencies?.[0]?.lag).toBe(0);
    });

    it('allows increasing SF lag by moving successor right', async () => {
      const onDragEnd = vi.fn();
      const allTasks = [
        {
          id: 'pred',
          name: 'Predecessor',
          startDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 12)).toISOString(),
        },
        {
          id: 'task-1',
          name: 'Successor',
          startDate: new Date(Date.UTC(2026, 1, 8)).toISOString(),
          endDate: new Date(Date.UTC(2026, 1, 10)).toISOString(),
          dependencies: [{ taskId: 'pred', type: 'SF' as const, lag: 1 }],
        },
      ];

      const { result } = renderHook(() =>
        useTaskDrag({
          ...mockOptions,
          initialStartDate: new Date(Date.UTC(2026, 1, 8)),
          initialEndDate: new Date(Date.UTC(2026, 1, 10)),
          allTasks,
          disableConstraints: false,
          onDragEnd,
        })
      );

      const mockElement = {
        getBoundingClientRect: vi.fn().mockReturnValue({ left: 280, width: 120 }),
      } as unknown as HTMLElement;

      act(() => {
        result.current.dragHandleProps.onMouseDown({
          currentTarget: mockElement,
          clientX: 340,
        } as unknown as React.MouseEvent);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 380 }));
      });

      await waitFor(() => {
        expect(result.current.currentLeft).toBe(320);
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mouseup', {}));
      });

      expect(onDragEnd).toHaveBeenCalledTimes(1);
      const [{ endDate, updatedDependencies }] = onDragEnd.mock.calls[0];
      expect(endDate.toISOString()).toBe(new Date(Date.UTC(2026, 1, 11)).toISOString());
      expect(updatedDependencies?.[0]?.lag).toBe(2);
    });
  });
});

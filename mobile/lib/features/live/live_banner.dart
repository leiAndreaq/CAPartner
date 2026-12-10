import 'package:flutter/material.dart';

import 'package:capartner/features/live/live_view.dart';
import 'package:capartner/theme/app_colors.dart';
import 'package:capartner/theme/app_text_styles.dart';

/// Puts a banner above [child], whatever screen it shows, while the admin's
/// live view is on, so the camera is never watched unannounced.
class LiveBanner extends StatelessWidget {
  const LiveBanner({super.key, required this.live, required this.child});

  /// The logged-in user's live view, if any.
  final ValueNotifier<LiveView?> live;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<LiveView?>(
      valueListenable: live,
      builder: (context, view, _) => view == null
          ? _layout(context, null, LiveStatus.off)
          : ValueListenableBuilder<LiveStatus>(
              valueListenable: view.status,
              builder: (context, status, _) => _layout(context, view, status),
            ),
    );
  }

  Widget _layout(BuildContext context, LiveView? view, LiveStatus status) {
    final on = status != LiveStatus.off;
    // The same shape on or off, so the screens below keep their state.
    return Column(
      children: [
        if (on) _banner(view!, status) else const SizedBox.shrink(),
        Expanded(
          child: MediaQuery.removePadding(
            context: context,
            removeTop: on,
            child: child,
          ),
        ),
      ],
    );
  }

  Widget _banner(LiveView view, LiveStatus status) {
    final text = switch (status) {
      LiveStatus.starting =>
        'Your admin is starting a live view of your camera.',
      LiveStatus.ending => 'Live view ended. Saving the recording…',
      _ when view.hasAudio =>
        'LIVE: your admin can see and hear you. This is recorded.',
      _ => 'LIVE: your admin can see you. This is recorded.',
    };
    return Material(
      color: AppColors.red,
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 8, 4),
          child: Row(
            children: [
              const Icon(
                Icons.videocam_rounded,
                size: 20,
                color: AppColors.white,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  text,
                  style: appTextStyle(
                    fontSize: 12,
                    lineHeight: 16,
                    weight: FontWeight.w700,
                    color: AppColors.white,
                  ),
                ),
              ),
              if (status == LiveStatus.ending)
                // Keeps the banner the same height.
                const SizedBox(height: 48)
              else
                TextButton(
                  onPressed: view.end,
                  style: TextButton.styleFrom(foregroundColor: AppColors.white),
                  child: const Text('End'),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

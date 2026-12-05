// ============================================================
// Locket Remote Config Rewrite — FULL UNLOCK + PHOTOBOOTH INTEGRATED
// Based on: hachlo/photobooth + hachlo/locket_gold_test + hachlo/photobooth-compose
// Author: crdevu / hachlo merge
// ============================================================
// DUAL-MODE SCRIPT:
//   - Khi chạy từ http-response (Firebase RC)  → rewrite remote config
//   - Khi chạy từ http-request  (generateFilteredImage) → inject photobooth frame
//   - Khi chạy từ http-response (generateFilteredImage) → rewrite compose URL
// ============================================================

var COMPOSE_BASE = "https://photobooth-compose.vercel.app/api/compose";
var FRAME_BASE   = "https://hachlo.github.io/photobooth";
var MY_VIDEO_DURATION = 45.0;
var durationStr = MY_VIDEO_DURATION.toString();
var MAX_SIZE_BYTES = 104857600;

// ============================================================
// DETECT MODE
// ============================================================
var isRequest  = (typeof $request  !== "undefined" && $request  !== null);
var isResponse = (typeof $response !== "undefined" && $response !== null);
var requestURL = isRequest ? ($request.url || "") : (isResponse && $response.url ? $response.url : "");

// ============================================================
// MODE A: PHOTOBOOTH REQUEST — intercept generateFilteredImage
// ============================================================
if (isRequest && requestURL.indexOf("generateFilteredImage") !== -1) {
    var reqBody = {};
    try { reqBody = JSON.parse($request.body || "{}"); } catch(e) { reqBody = {}; }

    var filterId = reqBody.filterId || reqBody.promptId || reqBody.filter || "";
    var isCustomFrame = (filterId.indexOf("my_") === 0);

    if (isCustomFrame) {
        // Inject custom frame URL — compose server sẽ dùng param này
        var frameUrl = FRAME_BASE + "/" + filterId + ".png";
        reqBody.customFrameUrl = frameUrl;
        reqBody.useCustomFrame  = true;
        reqBody.frameSource     = "github_pages";
        // Tag key để response phase có thể build compose URL
        reqBody._pbKey = filterId + "_" + Date.now();
    }

    // Luôn inject photobooth config
    reqBody.photobooth_enabled = true;
    reqBody.compose_backend = COMPOSE_BASE;

    $done({ body: JSON.stringify(reqBody) });

// ============================================================
// MODE B: PHOTOBOOTH RESPONSE — rewrite result URL to compose
// ============================================================
} else if (isResponse && requestURL.indexOf("generateFilteredImage") !== -1) {
    var resBody = {};
    try { resBody = JSON.parse($response.body || "{}"); } catch(e) { resBody = {}; }

    // Extract result URL
    var resultUrl = "";
    if (resBody.result && resBody.result.url) {
        resultUrl = resBody.result.url;
    } else if (resBody.url) {
        resultUrl = resBody.url;
    } else if (resBody.imageUrl) {
        resultUrl = resBody.imageUrl;
    }

    // Extract key param từ URL nếu có
    var kMatch = resultUrl.match(/[?&]k=([^&]*)/);
    var kParam = kMatch ? kMatch[1] : encodeURIComponent(resultUrl);

    if (resultUrl && resultUrl.indexOf("locketcamera.com/media/pb_") !== -1) {
        // Redirect result URL → photobooth-compose
        var composeUrl = COMPOSE_BASE + "?k=" + kParam;
        if (resBody.result && resBody.result.url) {
            resBody.result.url = composeUrl;
        } else if (resBody.url) {
            resBody.url = composeUrl;
        } else if (resBody.imageUrl) {
            resBody.imageUrl = composeUrl;
        }
    }

    $done({ body: JSON.stringify(resBody) });

// ============================================================
// MODE C: FIREBASE REMOTE CONFIG RESPONSE — full unlock
// ============================================================
} else {
    var ua = isRequest ? ($request.headers["User-Agent"] || $request.headers["user-agent"] || "") : "";
    var obj = {};
    try { obj = JSON.parse($response.body); } catch(e) { obj = {}; }

    if (!obj || typeof obj !== "object") obj = {};
    obj.state = "UPDATE";
    obj.templateVersion = String(Date.now());
    obj.Attention = "Congratulations! Please do not use them for commercial purposes!";
    obj.entries = obj.entries || {};
    obj.entries.cache_ttl_seconds = "0";
    obj.entries.client_cache_ttl_sec = "0";

    // ========================================================
    // 1. FEATURE GATES, PAYWALL, CỜ GOLD
    // ========================================================
    Object.assign(obj.entries, {
        feature_gates: JSON.stringify({
            app_icon_picker: "enabled", camera_roll: "enabled", camera_roll_video: "enabled",
            camera_roll_video_30s: "enabled", camera_roll_video_upload: "enabled",
            camera_roll_video_upload_30s: "enabled", camera_roll_longer_video: "enabled",
            camera_roll_longer_video_30s: "enabled", camera_theme: "enabled",
            locket_views: "enabled", long_captions: "enabled", longer_video: "enabled",
            longer_video_30s: "enabled", extended_video_30s: "enabled",
            photo_library_video: "enabled", photo_library_video_30s: "enabled",
            gallery_video: "enabled", gallery_video_30s: "enabled",
            can_upload_30s_video: "enabled", can_record_30s_video: "enabled",
            allow_longer_video_upload: "enabled", longer_video_upload: "enabled",
            unlimited_friends: "enabled", priority_support: "enabled",
            profile_badge: "enabled", profileBadge: "enabled",
            gold_since_badge: "enabled", goldSinceBadge: "enabled",
            gold_badge_profile_menu: "enabled", remove_ads: "enabled",
            video: "enabled", video_15s: "enabled", video_30s: "enabled",
            video_40s: "enabled", video_60s: "enabled", video_upload: "enabled",
            video_upload_30s: "enabled", custom_widget_frames: "enabled",
            streak_recovery: "enabled", streakRecovery: "enabled",
            streaks: "enabled", streak: "enabled", streak_visualizations: "enabled",
            streak_badge: "enabled", groups: "enabled", private_mode: "enabled",
            viewer_mode: "enabled", close_friends: "enabled",
            camera_filter_sheet: "enabled", camera_filters: "enabled",
            camera_filter: "enabled", filter: "enabled", filters: "enabled",
            photo_filters: "enabled", ai_filters: "enabled",
            holiday_effects: "enabled", holiday_filters: "enabled",
            holiday_filter: "enabled", ar_filters: "enabled",
            face_filters: "enabled", profile_cover: "enabled",
            profile_cover_photo: "enabled", profile_customization: "enabled",
            direct_message_camera: "enabled", directMessageCamera: "enabled",
            dm_camera: "enabled", dmCamera: "enabled",
            chat_camera: "enabled", chatCamera: "enabled",
            photo_reply: "enabled", photoReply: "enabled",
            reply_photo: "enabled", replyPhoto: "enabled",
            reply_moment_photo: "enabled", replyMomentPhoto: "enabled",
            moment_photo_reply: "enabled",
            messages_integration: "enabled", conversations_enabled: "enabled",
            // Photobooth feature gates
            photobooth: "enabled", photoboothEnabled: "enabled",
            photobooth_custom_frames: "enabled", photoboothCustomFrames: "enabled",
            photobooth_compose: "enabled", photoboothCompose: "enabled",
            custom_photobooth: "enabled", customPhotobooth: "enabled",
            photobooth_my_frames: "enabled", photoboothMyFrames: "enabled"
        }),
        upsell_features: JSON.stringify({
            app_icon_picker: false, camera_roll: false, camera_theme: false,
            locket_views: false, remove_ads: false, custom_widget_frames: false,
            filter: false, filters: false, camera_filter: false, camera_filters: false,
            holiday_filter: false, holiday_filters: false, holiday_effects: false,
            ai_filter: false, ai_filters: false,
            direct_message_camera: false, directMessageCamera: false,
            dm_camera: false, dmCamera: false,
            chat_camera: false, chatCamera: false,
            photo_reply: false, photoReply: false,
            reply_photo: false, replyPhoto: false,
            reply_moment_photo: false, replyMomentPhoto: false,
            photobooth: false, photoboothEnabled: false,
            photobooth_custom_frames: false, custom_photobooth: false
        }),
        paywall_presentation_config: JSON.stringify({
            uid: "paywall_testflight", onboarding: false, after_sent_moment: false,
            after_moment: false, after_capture: false, on_foreground: false,
            holiday_effects: false, camera_filters: false, camera_filter: false,
            filters: false, filter: false, ai_filter: false, ai_filters: false,
            filtered_image: false, filtered_images: false, generate_filtered_image: false,
            interval: 2592000, profile_banner: true
        }),
        feature_discovery_popup_config: JSON.stringify({
            tag: "LOCKET GOLD ALL FEATURES", tag_gradient: true, tag_style: "gold_gradient",
            title: "", layout_mode: "compact",
            feature_set: [
                { title: "", body: "Wishing you a pleasant experience", imageURL: "https://cdn.jsdelivr.net/gh/crdevu/e16f/assets/widget/zzonnya.png" },
                { title: "pages 2", body: "hachlo + crdevu", imageURL: "" }
            ],
            primary_button_title: "Xong", campaign: "locket_gold_welcome_v3",
            start_at: "2020-01-01T00:00:00", end_at: "2099-12-31T23:59:59", use_local_time_zone: true
        }),
        android_subscribe_gold_button_enabled: "false",
        profile_badge_visible: "true",
        lunar_new_year_app_icon_enabled: "true",
        settings_instagram_url: "https://www.instagram.com/",
        settings_tiktok_url: "https://tiktok.com/"
    });

    Object.assign(obj.entries, {
        country_code: "US", region_code: "US", is_us_user: "true",
        camera_filters_enabled: "true", camera_filter_enabled: "true",
        holiday_filters_enabled: "true", ai_filters_enabled: "true",
        camera_filter_gold_only: "false", camera_filters_gold_only: "false",
        holiday_filters_gold_only: "false", filter_gold_only: "false",
        filters_gold_only: "false", ai_filter_gold_only: "false",
        ai_filters_gold_only: "false", filter_paywall_enabled: "false",
        camera_filter_paywall_enabled: "false", filter_upsell_enabled: "false",
        require_gold_for_filters: "false", require_gold_for_filter: "false",
        requires_gold_for_filters: "false", requires_gold_for_filter: "false",
        requires_gold_for_camera_filters: "false", camera_filter_requires_gold: "false",
        camera_filters_require_gold: "false", ai_filter_requires_gold: "false",
        ai_filters_require_gold: "false", filter_requires_gold: "false",
        filters_require_gold: "false", filtered_image_requires_gold: "false",
        filtered_images_require_gold: "false", filtered_image_gold_only: "false",
        filtered_images_gold_only: "false", free_filters_enabled: "true",
        filter_selection_enabled: "true", camera_filter_sheet_selection_enabled: "true",
        sheet_filters_selectable: "true", dismiss_filter_sheet_on_select: "true",
        is_gold: "true", has_gold: "true", is_gold_user: "true",
        user_is_gold: "true", gold_user: "true", gold_active: "true",
        all_filters_free: "true", unlocked_filters: "true",
        camera_filter_max_count: "50", max_camera_filters: "50",
        history_undo_send_enabled: "true"
    });

    Object.assign(obj.entries, {
        history_ads_mode: "off", history_ads_prefetch_count: "0",
        history_ads_prefetch_immediate: "false", history_ads_prefetch_reroute: "false",
        history_ads_dynamic_insertion: "false", history_ads_refresh_prefetch_on_foreground: "false",
        history_ads_floor_price: "0", history_ads_floor_price_att: "0",
        history_ad_log_displayed_on_background: "false", history_ads_debug_menu: "false",
        sentry_sample_rate: "0", sentry_network_tracing: "false",
        sentry_performance_tracking: "false", sentry_trace_sample_rate: "0",
        sentry_profiles_sample_rate: "0"
    });

    // ========================================================
    // 2. CAMERA, VIDEO 45s
    // ========================================================
    obj.entries.camera = JSON.stringify({
        gold_max_duration: MY_VIDEO_DURATION, goldMaxDuration: MY_VIDEO_DURATION,
        max_duration: MY_VIDEO_DURATION, maxDuration: MY_VIDEO_DURATION,
        ultra_wide: true, ultraWide: true, volume_button: true, volumeButton: true,
        flash_button: true, telephoto: true, srgb: true, lanczos: true,
        quality_mbps: 0.6, qualityMbps: 0.6
    });

    obj.entries.camera_roll = JSON.stringify({
        gold_max_duration: MY_VIDEO_DURATION, goldMaxDuration: MY_VIDEO_DURATION,
        video_max_duration: MY_VIDEO_DURATION, videoMaxDuration: MY_VIDEO_DURATION,
        max_duration: MY_VIDEO_DURATION, maxDuration: MY_VIDEO_DURATION,
        trim_max_duration: MY_VIDEO_DURATION, trimMaxDuration: MY_VIDEO_DURATION,
        camera_roll_max_duration: MY_VIDEO_DURATION,
        camera_roll_video_max_duration: MY_VIDEO_DURATION,
        max_file_size: MAX_SIZE_BYTES, max_upload_bytes: MAX_SIZE_BYTES,
        max_size_bytes: MAX_SIZE_BYTES, quality_mbps: 0.6, qualityMbps: 0.6,
        flash_button: true
    });

    // ========================================================
    // 2A. CAMERA FILTER + STYLES + PHOTO REPLY
    // ========================================================
    var cameraFeatureGates = {};
    try { cameraFeatureGates = JSON.parse(obj.entries.feature_gates || "{}"); } catch(e) { cameraFeatureGates = {}; }
    Object.assign(cameraFeatureGates, {
        camera_filter_sheet: "enabled", cameraFilterSheet: "enabled",
        camera_filters: "enabled", camera_filter: "enabled",
        camera_styles: "enabled", cameraStyles: "enabled",
        camera_viewfinder_controls: "enabled", cameraViewfinderControls: "enabled",
        camera_theme: "enabled", cameraTheme: "enabled",
        direct_message_camera: "enabled", directMessageCamera: "enabled",
        dm_camera: "enabled", dmCamera: "enabled",
        chat_camera: "enabled", chatCamera: "enabled",
        photo_reply: "enabled", photoReply: "enabled",
        reply_photo: "enabled", replyPhoto: "enabled",
        reply_moment_photo: "enabled", replyMomentPhoto: "enabled",
        moment_photo_reply: "enabled",
        messages_integration: "enabled", conversations_enabled: "enabled",
        photobooth: "enabled", photobooth_custom_frames: "enabled",
        photobooth_my_frames: "enabled", custom_photobooth: "enabled"
    });
    obj.entries.feature_gates = JSON.stringify(cameraFeatureGates);

    var cameraFeatureGateOverrides = {};
    try { cameraFeatureGateOverrides = JSON.parse(obj.entries.feature_gates_override || "{}"); } catch(e) { cameraFeatureGateOverrides = {}; }
    Object.assign(cameraFeatureGateOverrides, {
        cameraFilterSheet: true, camera_filter_sheet: true,
        cameraStyles: true, camera_styles: true,
        cameraViewfinderControls: true, camera_viewfinder_controls: true,
        cameraTheme: true, camera_theme: true,
        direct_message_camera: true, directMessageCamera: true,
        dm_camera: true, chat_camera: true,
        photo_reply: true, photoReply: true,
        reply_photo: true, reply_moment_photo: true,
        photobooth: true, photobooth_custom_frames: true,
        photobooth_my_frames: true, custom_photobooth: true
    });
    obj.entries.feature_gates_override = JSON.stringify(cameraFeatureGateOverrides);

    Object.assign(obj.entries, {
        camera_filter_button: "true", camera_filter_button_enabled: "true",
        camera_filter_enabled: "true", camera_filters_enabled: "true",
        camera_filter_sheet: "true", camera_filter_sheet_enabled: "true",
        enable_camera_filter: "true", filter_picker_enabled: "true",
        camera_filter_gold_only: "false", camera_filters_gold_only: "false",
        camera_styles_enabled: "true", camera_styles_premium: "false",
        camera_style_entry: "true", camera_style_library: "true",
        camera_style_gold_badge: "true", camera_style_tooltip_shown: "true",
        camera_style_tooltip_tapped: "true", camera_style_upsell: "false",
        gold_camera_themes: "true", gold_camera_themes_profile_menu: "true",
        camera_theme_upsell: "false",
        camera_style_cybershot_w80: "true", camera_style_digicam: "true",
        camera_style_ricoh_gr_iii: "true", camera_style_vhs: "true",
        camera_style_quicksnap: "true", camera_style_funsaver: "true",
        camera_style_leica_m6: "true", camera_style_polaroid_600: "true",
        camera_style_instax_mini_12: "true", camera_style_super_8: "true",
        camera_style_lofi: "true", camera_style_fisheye: "true",
        camera_style_laptop: "true",
        camera_roll_preview_enabled: "true", camera_roll_video_enabled: "true",
        camera_roll_video_upload_enabled: "true",
        internal_camera_roll_video_upload_enabled: "true",
        longer_camera_roll_videos_enabled: "true",
        camera_roll_video_max_duration: durationStr, camera_roll_max_duration: durationStr,
        camera_roll_duration: durationStr, max_video_duration: durationStr,
        video_max_duration: durationStr, video_trim_max_duration: durationStr,
        trim_max_duration: durationStr, gold_max_duration: durationStr,
        goldMaxDuration: durationStr, max_file_size: MAX_SIZE_BYTES.toString(),
        max_upload_bytes: MAX_SIZE_BYTES.toString(), video_quality_mbps: "0.6",
        video_sound_enabled: "true", videoSoundEnabled: "true",
        camera_roll_video_sound_enabled: "true", cameraRollVideoSoundEnabled: "true",
        sound_enabled: "true", soundEnabled: "true",
        audio_enabled: "true", audioEnabled: "true",
        microphone_enabled: "true", microphoneEnabled: "true",
        camera_microphone_enabled: "true", cameraMicrophoneEnabled: "true",
        audio_session_deactivation_enabled: "true",
        profileBadge: "enabled", gold_badge: "enabled", goldBadge: "enabled",
        gold_since: "enabled", gold_since_badge: "enabled",
        gold_member_since: "enabled", show_gold_since: "enabled",
        profile_gold_badge: "enabled", profile_gold_card: "enabled",
        gold_membership_card: "enabled", gold_card: "enabled",
        profile_badge_visible: "enabled", gold_badge_profile_menu: "enabled",
        reply_prototype_enabled: "true", photo_reply_enabled: "true",
        photoReplyEnabled: "true", reply_photo_enabled: "true",
        reply_moment_photo_enabled: "true", direct_message_camera_enabled: "true",
        dm_camera_enabled: "true", chat_camera_enabled: "true",
        zoom_enabled: "true", upload_main: "false",
        upload_main_image_quality: "1.0", upload_main_image_size: "1440",
        upload_thumbnail_image_quality: "1.0", upload_thumbnail_image_size: "1020",
        // Photobooth remotes
        photobooth_enabled: "true", photoboothEnabled: "true",
        photobooth_compose_url: COMPOSE_BASE,
        photobooth_frame_base_url: FRAME_BASE,
        photobooth_custom_frames_enabled: "true",
        photobooth_my_frames_enabled: "true",
        custom_photobooth_enabled: "true",
        photobooth_requires_gold: "false",
        photobooth_gold_only: "false"
    });

    // ========================================================
    // 3. FRIENDS, MOMENTS, WIDGET, JOURNAL, CACHE
    // ========================================================
    Object.assign(obj.entries, {
        max_friends_count: "999999999", friend_limit_mode: "0",
        soft_friend_limit_threshold_count: "999999999",
        show_friend_limit_on_cam: "false", signup_max_friends_count: "999999999",
        celebrity_inbox_limit: "999999999", celebrity_inbox_enabled: "true",
        celebrity_vip_qr_redemption_enabled: "true",
        friend_limit_geo_override: JSON.stringify({ experiments: {}, area_code_overrides: {} }),
        friends_sheet_locket_count_config: JSON.stringify({ items: [
            { threshold: 0, icon_name: "heart" }, { threshold: 1, icon_name: "heart.fill" },
            { threshold: 10, emoji: "🤍" }, { threshold: 100, emoji: "💛" },
            { threshold: 500, emoji: "❤🔥" }, { threshold: 1000, emoji: "🌟🫶🌟" },
            { threshold: 2000, emoji: "✨💟✨" }, { threshold: 5000, emoji: "⚡😵💫⚡" },
            { threshold: 10000, emoji: "✨⚡😱⚡✨" }
        ]}),
        friend_locket_count_config: JSON.stringify({ items: [
            { threshold: 0, icon_name: "heart" }, { threshold: 1, icon_name: "heart.fill" },
            { threshold: 10, emoji: "🤍" }, { threshold: 100, emoji: "💛" },
            { threshold: 500, emoji: "❤🔥" }, { threshold: 1000, emoji: "✨💗✨" },
            { threshold: 2000, emoji: "✨⭐✨" }, { threshold: 5000, emoji: "✨💎✨" },
            { threshold: 10000, emoji: "✨🔐💛✨" }
        ]}),
        new_friends_monitoring_enabled: "true", improved_friend_suggestions: "true",
        show_friend_suggestions_by_default: "true", emoji_friend_suggestions: "true",
        prompt_contact_permissions_on_search: "true",
        populate_phone_numbers_from_suggest_friends: "true",
        hide_friends_enabled: "true", hide_invite_links: "false",
        hide_skip_contacts: "true", show_all_contacts: "true",
        show_invite_suggestions: "true", show_no_friends_bottom_sheet: "false",
        signup_allow_skip_add_friends: "true", signup_custom_profile_picture: "true",
        user_data_export_enabled: "true", username_suggestions_enabled: "true"
    });

    try {
        var streak = JSON.parse(obj.entries.streak_config || "{}");
        streak.minimum_recovery_count = 0;
        streak.minimum_display_count  = 0;
        obj.entries.streak_config = JSON.stringify(streak);
    } catch(e) {}

    Object.assign(obj.entries, {
        moment_views_enabled: "true", moment_views_v2: "true",
        record_moment_views: "true", notify_moment_views: "true",
        get_moment_views_as_cloud_function: "true", moment_reactions_v2: "true",
        chat_reactions_enabled: "true", conversation_reactions: "true",
        typing_indicators_enabled: "true", unsend_message_enabled: "true",
        reply_prototype_enabled: "true", messages_integration: "true",
        conversations_enabled: "true", fetch_moments_in_conversation: "true",
        hide_chat_button: "false", groups_enabled: "true",
        group_contact_invites_enabled: "true",
        groups_onboarding_accept_invite_preview_enabled: "true",
        chat_hyperlink_enabled_mode: "always_enabled",
        send_to_self_only_mode: "always_enabled",
        time_travel_rewind_v2_enabled: "true",
        conversation_drafts_enabled: "true",
        calendar_delete_moment_enabled: "true", calendar_rewind_enabled: "false",
        locket_yearbook_story_sharing_encouraged: "true",
        rollcall_enabled: "true", rollcall_comment_actions: "true",
        rollcall_profile_button: "true", rollcall_prompt_export_after_share: "true",
        rollcall_confirm_skip_tagging: "false", rollcall_tap_to_tag_enabled: "false"
    });

    Object.assign(obj.entries, {
        birthday_feature_config: JSON.stringify({
            profile_menu: true, prompt_interval: 86400, show_frame: true,
            sharing_preference_enabled: true, birthday_sharing_preference_enabled: true
        }),
        birthday_sharing_preference_enabled: "true",
        birthdaySharingPreferenceEnabled: "true",
        birthday_frame_enabled: "true",
        calendarFriendBirthdaysDisplayEnabled: "true",
        calendar_friend_birthdays_display_enabled: "true",
        calendar_friend_birthdays: JSON.stringify({
            fetching: true, calendar_display: true, calendarDisplay: true,
            feature_popup: true, featurePopup: true,
            settings_visibility_toggle_enabled: true, settingsVisibilityToggleEnabled: true,
            fetch_ttl_seconds: 300, fetchTtlSeconds: 300
        }),
        widget_frame_event_max_images: "0", android_widget_frame_event_enabled: "true",
        android_widget_rewind_event_enabled: "true",
        widget_badge_enabled: "true", widget_badge_v2: "true",
        widget_indicator_duration: "100001",
        widget_stale_state_enabled: "false", widget_stale_state_duration: "5",
        widget_last_sent_indicator: "false",
        widget_sync_token_reload_mode: "clearTokenNever",
        widget_looping_mode: "always", widget_looping_style: "reverse",
        widget_include_sent_to_self_only: "true",
        always_show_widget_in_full_color: "true",
        always_show_widget_badge_for_video: "true",
        widget_frame_event_enabled: "false",
        widget_frame_events_disabled: "false",
        custom_widget_frames_enabled: "true",
        restrict_widget_badge_update: "false",
        status_lock_screen_widget: "true",
        android_add_widget_button_on_home: "true",
        android_enable_widget_pinning: "true",
        add_widget_profile_menu: "true",
        pip_widget_setup: "go_home_cta",
        persist_widget_setup_step: "true",
        onboarding_widget_education_first: "true",
        widget_auth_fix: "true", widget_auth_fix_2: "true",
        widget_frame_event: JSON.stringify({
            uid: "midautumn_2026", url: "https://cdn.jsdelivr.net/gh/crdevu/e16f/assets/widget/wg_ig.png",
            use_local_time_zone: true, placement: "below",
            start_at: "2020-01-01T00:00:00", end_at: "2099-12-31T23:59:59"
        }),
        live_activity_onboarding: "true", live_activity_onboarding_variant: "friending",
        register_live_activity_push_to_start_token: "true",
        live_activity_remove_stale_start_token: "true",
        notification_preferences_live_activities: "true",
        notification_preferences: "true", notification_reply_body_visible: "true",
        prompt_notification_permissions_after_friending: "true",
        activity_bar_enabled: "true", journal_activity_bar_enabled: "true",
        journal_settings: JSON.stringify({
            debug_menu_enabled: false, focus_animation: false,
            compact_header: true, friends_button: false,
            reverse_scroll_direction: false, streak_visualization: true,
            streak_visualization_style: "gradient", streak_header_minimum_count: 0,
            streak_visualization_minimum_count: 2,
            overlay_indicators: { location: false, music: true, static_content: true, weather: true }
        }),
        qr_code_config: JSON.stringify({ profile_enabled: true, scanning_enabled: true }),
        custom_profile_pics: "true", profile_menu_v2_enabled: "true"
    });

    Object.assign(obj.entries, {
        storage_bucket: "gs://locket-img", storage_bucket_video: "gs://locket-video",
        image_cache_max_age_sec: "157680000", image_cache_max_size: "400000000",
        history_cache_age_days: "1000", user_cache_max_age_sec: "86400",
        friends_cache_max_age_sec: "86400", image_fetch_cache: "true",
        image_cache_use_shared: "true", use_doc_dir_for_image_cache: "true",
        efficient_history_cache_invalidation: "true",
        timestamp_based_history_fetches: "true", get_latest_moment_v2: "true",
        fetch_users_from_cloud_function: "false", refresh_interval: "60",
        firestore_refresh_v2: "true", firestore_refresh_v3: "true",
        keychain_access_retries: "true", blocked_users_cached_sync_enabled: "true",
        beta_features_enabled: "true", join_testflight_enabled: "true",
        safety_center: "true", help_center: "true", support_v2: "true",
        privacy_choices_setting: "true", request_att_permission: "true",
        invite_link_preview_variant: "4",
        share_history_config: JSON.stringify({ prompt_enabled: false, fetching_enabled: true }),
        share_history_prompt_enabled: "false",
        use_thumbnails_for_sharing: "true", use_thumbnails_in_timeline: "true",
        persist_onboarding_step: "true", onboarding_contact_permission_step: "true"
    });

    // ========================================================
    // 4. OVERLAY & CAPTIONS (giữ nguyên từ bản gốc)
    // ========================================================
    Object.assign(obj.entries, {
        overlay_navigator_enabled: "true",
        overlays_v2_config: JSON.stringify({ suggestions_enabled: true }),
        captions_enabled: "true", music_caption_enabled: "true",
        music_caption_song_preview_enabled: "true", link_caption_link_enabled: "true",
        overlay_dynamic_captions: JSON.stringify([
            "standard", "poll", "color_palette", "review", "music", "location",
            "weather", "time", "streak", "star_sign", "party_time", "locket_count",
            "good_morning", "goodnight", "ootd", "miss_you", "custom",
            "halloween_2026", "autumn_2026", "christmas_eve_2026", "christmas_day_2026",
            "new_years_eve_2027", "new_years_day_2027", "new_years_day_2027_alternate",
            "no_memory", "quote", "breaking_news", "link", "music_recognition"
        ])
        // overlay_items giữ nguyên từ bản gốc (đã có đầy đủ)
    });

    // ========================================================
    // 5. FILTER CONFIG — PHOTOBOOTH (hachlo style my_* + existing)
    // ========================================================

    // --- Custom frames từ hachlo/photobooth GitHub Pages ---
    var hachloCustomFrames = [
        // Frames from hachlo.github.io/photobooth/my_*.png
        { uid: "my_4o_01",    name: "4 Ô Custom",      colors: ["#FFD6E0","#FFE4EC"], icon: FRAME_BASE+"/my_4o_01_icon.png" },
        { uid: "my_campha_02",name: "Cam Pha Custom",   colors: ["#FDE68A","#D6A36A"], icon: FRAME_BASE+"/my_campha_02_icon.png" },
        { uid: "my_hk_01",    name: "Hello Kitty 1",    colors: ["#FF758C","#FF7EB3"], icon: FRAME_BASE+"/my_hk_01_icon.png" },
        { uid: "my_hk_02",    name: "Hello Kitty 2",    colors: ["#FFB6C1","#FF69B4"], icon: FRAME_BASE+"/my_hk_02_icon.png" },
        { uid: "my_toion_01", name: "Toion Custom",      colors: ["#A8E6CF","#88D49E"], icon: FRAME_BASE+"/my_toion_01_icon.png" },
        { uid: "my_uneti_70", name: "Uneti 70",          colors: ["#D8B4F8","#C3B1E1"], icon: FRAME_BASE+"/my_uneti_70_icon.png" }
    ];

    var hachloFilterDefs = hachloCustomFrames.map(function(f) {
        var frameUrl = FRAME_BASE + "/" + f.uid + ".png";
        return {
            uid: f.uid, id: f.uid, name: f.name,
            prompt: f.uid,
            productUrl: null,
            colors: f.colors, captureButtonColors: f.colors,
            icon: {
                url: f.icon, iconUrl: f.icon, remoteImage: f.icon,
                sfSymbol: "square.grid.2x2", emoji: ""
            },
            textColor: "#FFFFFF",
            style: "cutout",
            overlay: true,
            overlayImageUrl: frameUrl, overlayImageURL: frameUrl,
            imageUrl: frameUrl, iconUrl: f.icon,
            referenceImages: [],
            requires_gold: false, requiresGold: false,
            is_gold: false, isGold: false,
            unlocked: true, is_unlocked: true, isUnlocked: true,
            free: true,
            allowsTryFilter: true, allows_try_filter: true,
            tryButtonEnabled: true, try_button_enabled: true,
            type: "normal", filterType: "cutout",
            // Photobooth compose metadata
            compose_url: COMPOSE_BASE,
            frame_url: frameUrl,
            is_custom_frame: true, isCustomFrame: true,
            use_compose_backend: true
        };
    });

    // Existing photobooth filters (từ bản gốc)
    var existingPhotoboothFilters = [
        { uid: "photobooth_4cut", id: "photobooth_4cut", name: "Photobooth 4 ô", prompt: "photobooth_4cut", productUrl: null, colors: ["#FFD6E0","#FFE4EC"], captureButtonColors: ["#FFD6E0","#FFE4EC"], icon: { url: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_4cut.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_4cut.png", remoteImage: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_4cut.png", sfSymbol: "square.grid.2x2", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_4cut.png", overlayImageURL: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_4cut.png", imageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_4cut.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_4cut.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "cutout" },
        { uid: "photobooth_cute", id: "photobooth_cute", name: "Photobooth Cute", prompt: "photobooth_cute", productUrl: null, colors: ["#FFD6E0","#FFE4EC"], captureButtonColors: ["#FFD6E0","#FFE4EC"], icon: { url: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_cute.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_cute.png", remoteImage: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_cute.png", sfSymbol: "square.grid.2x2", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_cute.png", overlayImageURL: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_cute.png", imageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_cute.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/photobooth_cute.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "cutout" },
        { uid: "pb_holo_4cut", id: "pb_holo_4cut", name: "Photobooth Y2K Holo", prompt: "pb_holo_4cut", productUrl: null, colors: ["#C4B5FD","#E0E7FF"], captureButtonColors: ["#C4B5FD","#E0E7FF"], icon: { url: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_holo_4cut.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_holo_4cut.png", remoteImage: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_holo_4cut.png", sfSymbol: "square.grid.2x2", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_holo_4cut.png", overlayImageURL: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_holo_4cut.png", imageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_holo_4cut.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_holo_4cut.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "cutout" },
        { uid: "pb_scrapbook_ripped_4cut", id: "pb_scrapbook_ripped_4cut", name: "Photobooth Scrapbook", prompt: "pb_scrapbook_ripped_4cut", productUrl: null, colors: ["#D6A36A","#FDE68A"], captureButtonColors: ["#D6A36A","#FDE68A"], icon: { url: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_scrapbook_ripped_4cut.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_scrapbook_ripped_4cut.png", remoteImage: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_scrapbook_ripped_4cut.png", sfSymbol: "square.grid.2x2", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_scrapbook_ripped_4cut.png", overlayImageURL: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_scrapbook_ripped_4cut.png", imageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_scrapbook_ripped_4cut.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_scrapbook_ripped_4cut.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "cutout" },
        { uid: "pb_ripped_paper_4cut", id: "pb_ripped_paper_4cut", name: "Photobooth Ripped Paper", prompt: "pb_ripped_paper_4cut", productUrl: null, colors: ["#EF4444","#FCA5A5"], captureButtonColors: ["#EF4444","#FCA5A5"], icon: { url: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_ripped_paper_4cut.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_ripped_paper_4cut.png", remoteImage: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_ripped_paper_4cut.png", sfSymbol: "square.grid.2x2", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_ripped_paper_4cut.png", overlayImageURL: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_ripped_paper_4cut.png", imageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_ripped_paper_4cut.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_ripped_paper_4cut.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "cutout" },
        { uid: "pb_denim_ripped_2x2", id: "pb_denim_ripped_2x2", name: "Photobooth Denim 4 ô", prompt: "pb_denim_ripped_2x2", productUrl: null, colors: ["#38BDF8","#93C5FD"], captureButtonColors: ["#38BDF8","#93C5FD"], icon: { url: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_denim_ripped_2x2.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_denim_ripped_2x2.png", remoteImage: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_denim_ripped_2x2.png", sfSymbol: "square.grid.2x2", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_denim_ripped_2x2.png", overlayImageURL: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_denim_ripped_2x2.png", imageUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_denim_ripped_2x2.png", iconUrl: "https://locket-vip.mhiep20077.workers.dev/assets/frames/pb_denim_ripped_2x2.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "cutout" }
    ];

    // Merge: hachlo custom frames TRƯỚC, existing AFTER
    var allPhotoboothFilters = hachloFilterDefs.concat(existingPhotoboothFilters);

    // Existing Tarot filters (từ bản gốc - giữ nguyên)
    var tarotFilters = [
        { uid: "tr_the_magician", id: "tr_the_magician", name: "Tarot Hành Động", prompt: "tr_the_magician", productUrl: null, colors: ["#E11D48","#FB7185"], captureButtonColors: ["#E11D48","#FB7185"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_magician.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_magician.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_magician.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_magician.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_magician.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_magician.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_magician.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" },
        { uid: "tr_all_seing_eye", id: "tr_all_seing_eye", name: "Tarot Sự Thật", prompt: "tr_all_seing_eye", productUrl: null, colors: ["#84CC16","#65A30D"], captureButtonColors: ["#84CC16","#65A30D"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/all_seeing_eye.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/all_seeing_eye.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/all_seeing_eye.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/all_seeing_eye.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/all_seeing_eye.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/all_seeing_eye.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/all_seeing_eye.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" },
        { uid: "tr_the_hermit", id: "tr_the_hermit", name: "Tarot Định Hướng", prompt: "tr_the_hermit", productUrl: null, colors: ["#DC2626","#FBBF24"], captureButtonColors: ["#DC2626","#FBBF24"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_hermit.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_hermit.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_hermit.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_hermit.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_hermit.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_hermit.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_hermit.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" },
        { uid: "tr_the_moon", id: "tr_the_moon", name: "Tarot Cảm Xúc", prompt: "tr_the_moon", productUrl: null, colors: ["#38BDF8","#818CF8"], captureButtonColors: ["#38BDF8","#818CF8"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_moon.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_moon.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_moon.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_moon.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_moon.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_moon.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_moon.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" },
        { uid: "tr_the_sun", id: "tr_the_sun", name: "Tarot Thành Công", prompt: "tr_the_sun", productUrl: null, colors: ["#0F172A","#E2E8F0"], captureButtonColors: ["#0F172A","#E2E8F0"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_sun.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_sun.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_sun.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_sun.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_sun.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_sun.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_sun.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" },
        { uid: "tr_wheel_of_forutne", id: "tr_wheel_of_forutne", name: "Tarot Vận May", prompt: "tr_wheel_of_forutne", productUrl: null, colors: ["#EA580C","#EF4444"], captureButtonColors: ["#EA580C","#EF4444"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/wheel_of_fortune.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/wheel_of_fortune.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/wheel_of_fortune.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/wheel_of_fortune.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/wheel_of_fortune.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/wheel_of_fortune.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/wheel_of_fortune.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" },
        { uid: "tr_the_high_hierophant", id: "tr_the_high_hierophant", name: "Tarot Tri Thức", prompt: "tr_the_high_hierophant", productUrl: null, colors: ["#3B82F6","#6366F1"], captureButtonColors: ["#3B82F6","#6366F1"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_hierophant.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_hierophant.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_hierophant.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_hierophant.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_hierophant.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_hierophant.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_hierophant.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" },
        { uid: "tr_the_high_priestess", id: "tr_the_high_priestess", name: "Tarot Dự Báo", prompt: "tr_the_high_priestess", productUrl: null, colors: ["#A855F7","#EC4899"], captureButtonColors: ["#A855F7","#EC4899"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_priestess.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_priestess.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_priestess.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_priestess.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_priestess.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_priestess.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/the_high_priestess.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" },
        { uid: "tr_temperance", id: "tr_temperance", name: "Tarot Công Việc", prompt: "tr_temperance", productUrl: null, colors: ["#06B6D4","#F43F5E"], captureButtonColors: ["#06B6D4","#F43F5E"], icon: { url: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/temperance.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/temperance.png", remoteImage: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/temperance.png", sfSymbol: "sparkles", emoji: "" }, textColor: "#FFFFFF", style: "cutout", overlay: true, overlayImageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/temperance.png", overlayImageURL: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/temperance.png", imageUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/temperance.png", iconUrl: "https://raw.githubusercontent.com/crdevu/e16f/refs/heads/main/assets/tarots/temperance.png", referenceImages: [], requires_gold: false, requiresGold: false, is_gold: false, isGold: false, unlocked: true, is_unlocked: true, isUnlocked: true, free: true, allowsTryFilter: true, allows_try_filter: true, tryButtonEnabled: true, try_button_enabled: true, type: "normal", filterType: "normal" }
    ];

    // ========================================================
    // 6. GROUPS — hachlo MY_FRAMES GROUP THÊM VÀO ĐẦU
    // ========================================================
    var hachloMyFrameIds = hachloCustomFrames.map(function(f) { return f.uid; });
    var existingPbIds = existingPhotoboothFilters.map(function(f) { return f.uid; });

    var customFilterGroups = [
        // NEW: nhóm custom frames của hachlo (my_*)
        {
            id: "group_hachlo_my_frames",
            title: { en: "MY FRAMES 🎨" },
            filter_ids: hachloMyFrameIds,
            requires_gold: false, unlocked: true, free: true,
            compose_backend: COMPOSE_BASE,
            frame_base: FRAME_BASE
        },
        { id: "group_tarots", title: { en: "TAROT" }, filter_ids: ["tr_the_magician","tr_all_seing_eye","tr_the_hermit","tr_the_moon","tr_the_sun","tr_wheel_of_forutne","tr_the_high_hierophant","tr_the_high_priestess","tr_temperance"], requires_gold: false, unlocked: true, free: true },
        { id: "group_photobooth", title: { en: "KHUNG & PHOTOBOOTH" }, filter_ids: existingPbIds, requires_gold: false, unlocked: true, free: true },
        { id: "group_goofy", title: { en: "GOOFY" }, filter_ids: ["okay_wig","influencer","looks_maxxing","toothless","bye_brows"], requires_gold: false, unlocked: true, free: true },
        { id: "group_looks", title: { en: "LOOKS" }, filter_ids: ["bowling_ball","blonde_bleached","beard","bob_cut","buns","tatted","mohawk","braces","bye_brows"], requires_gold: false, unlocked: true, free: true },
        { id: "group_celebrate", title: { en: "CELEBRATE" }, filter_ids: ["slimed","princess","disco_lights","cash_money","happy_birthday"], requires_gold: false, unlocked: true, free: true },
        { id: "group_cute", title: { en: "CUTE" }, filter_ids: ["cutesy","sticker_face","flower_crown","love_bug"], requires_gold: false, unlocked: true, free: true },
        { id: "group_costumes", title: { en: "COSTUMES" }, filter_ids: ["wedding","cowboy_cowgirl","giraffe","clown"], requires_gold: false, unlocked: true, free: true },
        { id: "group_holidays", title: { en: "HOLIDAYS" }, filter_ids: ["easter_bunney_cutout","easter_chick_cutout","bearded","leprechaun","lucky_face","sweet_hearts","elf_cutout","santa_cutout","frosty"], requires_gold: false, unlocked: true, free: true }
    ];

    var customPickerFilters = hachloMyFrameIds.concat([
        "okay_wig","influencer","looks_maxxing","toothless","bye_brows",
        "bowling_ball","blonde_bleached","beard","bob_cut","buns",
        "tatted","mohawk","braces","slimed","princess",
        "disco_lights","cash_money","happy_birthday","cutesy","sticker_face",
        "flower_crown","love_bug","wedding","cowboy_cowgirl","giraffe",
        "clown","easter_bunney_cutout","easter_chick_cutout","bearded","leprechaun",
        "lucky_face","sweet_hearts","elf_cutout","santa_cutout","frosty",
        "tr_the_magician","tr_all_seing_eye","tr_the_hermit","tr_the_moon","tr_the_sun",
        "tr_wheel_of_forutne","tr_the_high_hierophant","tr_the_high_priestess","tr_temperance"
    ]).concat(existingPbIds);

    var allRemoteFilters = tarotFilters.concat(allPhotoboothFilters);

    var locketCameraFilterConfig = {
        allows_custom_filters: true,
        show_filter_button: true,
        sheet_enabled: true,
        open_sheet_immediately: true,
        sheet_filters: customFilterGroups,
        picker_filters: customPickerFilters,
        remote_filters: allRemoteFilters,
        filters: allRemoteFilters,
        // Photobooth compose integration config
        photobooth_compose_url: COMPOSE_BASE,
        photobooth_frame_base_url: FRAME_BASE,
        custom_frame_prefix: "my_",
        custom_frame_requires_compose: true
    };

    var locketCelebrityFilterConfig = {
        celebrityUid: "locket_admin_custom",
        cameraFilterConfig: locketCameraFilterConfig
    };

    Object.assign(obj.entries, {
        camera_filter_config: JSON.stringify(locketCameraFilterConfig),
        celebrity_filter_config: JSON.stringify(locketCelebrityFilterConfig)
    });

    // ========================================================
    // 7. HÀM VẢ CỰC MẠNH (force override)
    // ========================================================
    function hamVaForceOverride(entries) {
        if (!entries || typeof entries !== "object") return;

        var durationKeys = [
            "max_video_duration","video_max_duration","camera_roll_max_duration",
            "camera_roll_video_max_duration","camera_roll_duration",
            "video_trim_max_duration","trim_max_duration","gold_max_duration","goldMaxDuration"
        ];
        for (var i = 0; i < durationKeys.length; i++) {
            entries[durationKeys[i]] = "45.0";
        }

        entries["is_gold"] = "true"; entries["has_gold"] = "true";
        entries["is_gold_user"] = "true"; entries["user_is_gold"] = "true";
        entries["gold_user"] = "true"; entries["gold_active"] = "true";
        entries["all_filters_free"] = "true"; entries["unlocked_filters"] = "true";
        entries["free_filters_enabled"] = "true"; entries["filter_selection_enabled"] = "true";
        entries["require_gold_for_filters"] = "false"; entries["requires_gold_for_filters"] = "false";
        entries["camera_filter_gold_only"] = "false"; entries["camera_filters_gold_only"] = "false";
        entries["filter_gold_only"] = "false"; entries["filters_gold_only"] = "false";
        entries["ai_filter_gold_only"] = "false"; entries["ai_filters_gold_only"] = "false";
        entries["filter_paywall_enabled"] = "false"; entries["camera_filter_paywall_enabled"] = "false";
        entries["filter_upsell_enabled"] = "false";
        entries["cache_ttl_seconds"] = "0"; entries["client_cache_ttl_sec"] = "0";
        entries["video_sound_enabled"] = "true"; entries["videoSoundEnabled"] = "true";
        entries["camera_roll_video_sound_enabled"] = "true"; entries["cameraRollVideoSoundEnabled"] = "true";
        entries["sound_enabled"] = "true"; entries["soundEnabled"] = "true";
        entries["audio_enabled"] = "true"; entries["audioEnabled"] = "true";
        entries["microphone_enabled"] = "true"; entries["microphoneEnabled"] = "true";
        entries["camera_microphone_enabled"] = "true"; entries["cameraMicrophoneEnabled"] = "true";
        entries["profileBadge"] = "enabled"; entries["gold_badge"] = "enabled";
        entries["goldBadge"] = "enabled"; entries["gold_since"] = "enabled";
        entries["gold_since_badge"] = "enabled"; entries["gold_member_since"] = "enabled";
        entries["show_gold_since"] = "enabled"; entries["profile_gold_badge"] = "enabled";
        entries["profile_gold_card"] = "enabled"; entries["gold_membership_card"] = "enabled";
        entries["gold_card"] = "enabled"; entries["profile_badge_visible"] = "enabled";
        entries["gold_badge_profile_menu"] = "enabled"; entries["gold_camera_themes"] = "enabled";
        entries["camera_roll_preview_enabled"] = "true";
        entries["camera_roll_video_trimming_enabled"] = "true";
        entries["internal_camera_roll_video_upload_enabled"] = "true";
        entries["camera_roll_video_upload_enabled"] = "true";
        entries["reply_prototype_enabled"] = "true"; entries["photo_reply_enabled"] = "true";
        entries["photoReplyEnabled"] = "true"; entries["reply_photo_enabled"] = "true";
        entries["reply_moment_photo_enabled"] = "true";
        entries["direct_message_camera_enabled"] = "true";
        entries["dm_camera_enabled"] = "true"; entries["chat_camera_enabled"] = "true";
        entries["messages_integration"] = "true"; entries["conversations_enabled"] = "true";
        // Force photobooth unlock
        entries["photobooth_enabled"] = "true"; entries["photoboothEnabled"] = "true";
        entries["photobooth_custom_frames_enabled"] = "true";
        entries["photobooth_my_frames_enabled"] = "true";
        entries["custom_photobooth_enabled"] = "true";
        entries["photobooth_requires_gold"] = "false";
        entries["photobooth_gold_only"] = "false";
        entries["photobooth_compose_url"] = COMPOSE_BASE;
        entries["photobooth_frame_base_url"] = FRAME_BASE;

        var fg = {};
        try { fg = JSON.parse(entries["feature_gates"] || "{}"); } catch(e) { fg = {}; }
        Object.assign(fg, {
            direct_message_camera: "enabled", directMessageCamera: "enabled",
            dm_camera: "enabled", dmCamera: "enabled",
            chat_camera: "enabled", chatCamera: "enabled",
            photo_reply: "enabled", photoReply: "enabled",
            reply_photo: "enabled", replyPhoto: "enabled",
            reply_moment_photo: "enabled", replyMomentPhoto: "enabled",
            moment_photo_reply: "enabled",
            messages_integration: "enabled", conversations_enabled: "enabled",
            photobooth: "enabled", photobooth_custom_frames: "enabled",
            photobooth_my_frames: "enabled", custom_photobooth: "enabled"
        });
        entries["feature_gates"] = JSON.stringify(fg);

        var fgo = {};
        try { fgo = JSON.parse(entries["feature_gates_override"] || "{}"); } catch(e) { fgo = {}; }
        Object.assign(fgo, {
            direct_message_camera: true, directMessageCamera: true,
            dm_camera: true, chat_camera: true,
            photo_reply: true, photoReply: true,
            reply_photo: true, reply_moment_photo: true,
            photobooth: true, photobooth_custom_frames: true,
            photobooth_my_frames: true, custom_photobooth: true
        });
        entries["feature_gates_override"] = JSON.stringify(fgo);

        var uf = {};
        try { uf = JSON.parse(entries["upsell_features"] || "{}"); } catch(e) { uf = {}; }
        Object.assign(uf, {
            direct_message_camera: false, directMessageCamera: false,
            dm_camera: false, dmCamera: false,
            chat_camera: false, chatCamera: false,
            photo_reply: false, photoReply: false,
            reply_photo: false, replyPhoto: false,
            reply_moment_photo: false, replyMomentPhoto: false,
            photobooth: false, photobooth_custom_frames: false,
            custom_photobooth: false
        });
        entries["upsell_features"] = JSON.stringify(uf);

        // Đảm bảo filter config không bị ghi đè
        entries["camera_filter_config"] = JSON.stringify(locketCameraFilterConfig);
        entries["celebrity_filter_config"] = JSON.stringify(locketCelebrityFilterConfig);
    }
    hamVaForceOverride(obj.entries);

    $done({ body: JSON.stringify(obj) });
}

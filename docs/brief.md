# Algo Watch brief

What the ranking code X publishes at github.com/xai-org/x-algorithm says right now. A script made this page from that code and from notes that each name their source file. It is something to read and check, not a set of instructions.

Newest release read: 26cc4357 (2026-12-10 02:49 UTC). Settings last synced from X's production: 2026-12-09 16:00 UTC. Releases read since 2026-08-13: 75.

## What each action is worth in the ranker (vm-ranker/params.rs)

The number is the weight in X's code. In brackets, the same weight divided by the weight of a like (one like is 0.708). Each weight multiplies a predicted chance, not a count, so the bracket compares weights; it does not mean that many likes cancel one such action (X's code says so in xai-value-model/scoring.rs). A minus pushes a post down. A weight of 0 is written in the code and does nothing today.

- Copy link: 20.0 (28.25 likes). ShareViaCopyLinkWeight
- Reply between mutuals (bonus): 15.0 (21.19 likes). BidirectionalFollowReplyWeightBoost
- Reply: 5.0 (7.06 likes). ReplyWeight
- Share by DM: 5.0 (7.06 likes). ShareViaDmWeight
- Quote: 5.0 (7.06 likes). QuoteWeight
- Follow: 4.0 (5.65 likes). FollowAuthorWeight
- Share: 2.118 (2.99 likes). ShareWeight
- Repost: 1.0 (1.41 likes). RetweetWeight
- Like: 0.708. FavoriteWeight
- Time after opening: 0.385 (0.54 likes). ContClickDwellTimeWeight
- Open the post: 0.274 (0.39 likes). ClickWeight
- Open a link: 0.2 (0.28 likes). OpenLinkWeight
- Open a photo: 0.05 (0.07 likes). PhotoExpandWeight
- Stop on the post: 0.05 (0.07 likes). DwellWeight
- Open the quoted post: 0.05 (0.07 likes). QuotedClickWeight
- Time on the post: 0.0075 (0.01 likes). ContDwellTimeWeight
- Open a video: 0.0. VideoOpenWeight
- Profile visit: 0.0. ProfileClickWeight
- Video view: 0.0. VqvWeight
- Finished the video: 0.0. CompletionWeight
- Scrolled past: -0.02 (-0.03 likes). NotDwelledWeight
- Block: -31.2 (-44.07 likes). BlockAuthorWeight
- "Not interested": -55.72 (-78.7 likes). NotInterestedWeight
- Mute: -58.8 (-83.05 likes). MuteAuthorWeight
- Report: -234.0 (-330.51 likes). ReportWeight

## Switches and limits in the ranker

- "Finished the video": minimum length (ms): 30_000. CompletionMinVideoDurationMs. Only videos at least this long count for the finished-video score.
- "Bait" labels take effect: true. ExcludeIneligibleEngagementHeads. When on, a post labeled as pushing for replies, shares or clicks loses its score for that action.
- One copy per feed (ranker switch): true. ContentDedupEnabled. When on, the ranker keeps only the best-scoring copy of the same media in a feed.
- Cut for high repost-to-like posts: false. NegativityDemotionEnabled. A cut for non-followers' posts with many reposts per like or unusually many link clicks.
- Repost-to-like cut: multiplier: 0.3. NegativityDemotionMultiplier. The score of a post caught by that cut is multiplied by this.
- Repost-to-like cut: ratio: 0.07. NegativityDemotionRepostLikeRatio. Reposts divided by likes above this can trigger the cut.
- Repost-to-like cut: minimum likes: 50. NegativityDemotionMinLikes. The ratio is only checked on posts with at least this many likes.
- Repost-to-like cut: link-click ratio: 1.5. NegativityDemotionOpenLinkRatio. A predicted link-click score this many times the typical top post can also trigger the cut.

## The newest releases that changed a setting

### 2026-12-10 02:49 UTC, commit 26cc4357
- VMRankerSendContentDedupInputs: changed from false to true (home-mixer/params/param.rs)
- VideoCarouselSeeLessOftenHideHours: changed from 72 to 720 (home-mixer/params/param.rs)
- VideoCarouselEmbeddingDedupeThreshold: changed from 0.72 to 0.75 (home-mixer/params/param.rs)
- VideoCarouselEmbeddingVersion: changed from "v8_search_1" to "v8_search_video_1" (home-mixer/params/param.rs)
- ContentDedupEnabled: changed from false to true (vm-ranker/params.rs)

### 2026-12-09 08:11 UTC, commit b69f594d
- ShadowTrafficPhoenixClusterRates: changed from vec![ "Experiment12Fou:0.3".to_string(), "Experiment18Fou:0… to vec![ "Experiment12Fou:0.3".to_string(), "Experiment18Fou:0… (home-mixer/params/param.rs)
- EnableNonNsfwConsumerSoftNsfwFilter: changed from true to false (home-mixer/params/param.rs)
- AdsUserStateFirstAdAfterPosts: added at vec![] (home-mixer/params/param.rs)
- AdsTopFirstAdAfterPosts: added at 0 (home-mixer/params/param.rs)
- AdsLaterKeepPct: added at 100 (home-mixer/params/param.rs)
- VideoCarouselBackoffScheduleMinutes: added at vec![] (home-mixer/params/param.rs)
- rust_home_mixer_video_carousel_backoff_views_since_ms: removed (was 0) (home-mixer/params/param.rs)

### 2026-12-08 04:09 UTC, commit c0101e4d
- EnableCachedCritic: added at false (home-mixer/params/param.rs)
- CachedCriticTopK: added at 300 (home-mixer/params/param.rs)
- EnableNonNsfwConsumerSoftNsfwFilter: changed from false to true (home-mixer/params/param.rs)
- EnableOrganicSameAuthorAdFilter: changed from false to true (home-mixer/params/param.rs)
- VideoCarouselTapperFatigueMinutes: added at 0 (home-mixer/params/param.rs)
- CriticWeight: added at 0.0 (vm-ranker/params.rs)
- CriticPoolTopK: added at 200 (vm-ranker/params.rs)

## Labels that limit a post (under-the-hood/strato/lib/underTheHoodLabels.strato)

X's own words for what each one does.

- NSFW_HIGH_RECALL: Post hidden from recommendations to non-followers and from underage users, users without a stated age, and logged out users.
- NSFW_HIGH_PRECISION: Post shown behind content warning, hidden from recommendations to non-followers and hidden from underage users, users without a stated age, and logged out users. In India, this content is shown as restricted due to loca…
- NSFW_TEXT: Post hidden from recommendations to non-followers, and hidden from underage users, users without a stated age, and logged out users.
- NSFW_CARD_IMAGE: Post shown behind content warning and hidden from recommendations to non-followers and hidden from underage users, users without a stated age and logged out users.
- SOFT_NSFW: Post hidden from recommendations to non-followers for new accounts with limited activity.
- GORE_AND_VIOLENCE_HIGH_PRECISION: Post shown behind content warning, hidden from recommendations to non-followers and hidden from underage users, users without a stated age, and logged out users.
- SPAM_HIGH_RECALL: Post hidden from recommendations to non-followers.
- SPAM: Post is not shown on X.
- MALICIOUS_URL: Post hidden from recommendations to non-followers.
- BRAZIL_ELECTION_LEGAL: In Brazil, post hidden from recommendations.
- DO_NOT_AMPLIFY: Included in this report since any posts that have this label would be hidden from recommendations to non-followers.
- PDNA: Post is not shown on X while pending further review.
- BOUNCE: Post is not shown on X while pending deletion by the author.
- FOR_EMERGENCY_USE_ONLY: Posts that have this label would be shown behind a notice and not shown in the Home timeline.
- FOSNR_ABUSE: Post discoverability is restricted to the author's profile. All users can see a label explaining that the post has limited visibility.
- FOSNR_HATEFUL_CONDUCT: Post discoverability is restricted to the author's profile. All users can see a label explaining that the post has limited visibility.
- FOSNR_VIOLENT_SPEECH: Post discoverability is restricted to the author's profile. All users can see a label explaining that the post has limited visibility.
- FOSNR_CIVIC_INTEGRITY: Post discoverability is restricted to the author's profile. All users can see a label explaining that the post has limited visibility.
- FOSNR_ABUSE_INSULTS: Post hidden from recommendations to non-followers. All users can see a label explaining that the post has limited visibility.
- PROMOTES_REPLIES: Predicted replies are not counted when ranking this post in the Home timeline.
- PROMOTES_SHARES: Predicted shares are not counted when ranking this post in the Home timeline.
- PROMOTES_CLICKS: Predicted clicks into the post and time spent viewing it after clicking are not counted when ranking this post in the Home timeline.
- NSFW_ADMIN: Post shown behind content warning, hidden from recommendations to non-followers and from underage users, users without a stated age, and logged out users.

## Notes from reading the code, newest first

### 2026-12-10: Saves are predicted but carry no weight in the ranker's score
Read on 10 Dec 2026 at commit 26cc4357, the newest. Each point names its file. The weights below are the defaults mirrored in the published params file (its header says it was last synced on 9 Dec 2026). The values X runs with in production, and the trained model's own weights, are not published, so this says what the code does, not how a post will do.
- The score is a weighted sum of predicted actions (vm-ranker/scoring/value_model.rs, weights_from_params). Its terms are likes, replies, reposts, photo expands, video opens, clicks, link opens, profile clicks, video quality views, shares (also by DM and by copied link), dwell, quotes, clicks and video views on a quoted…
- The predictions the value model reads (head_predictions in value_model.rs) include no bookmark prediction either; the word does not appear in that file.
- Bookmarks are predicted elsewhere. The user-debias step (vm-ranker/scoring/debias.rs) lists "bookmark" among its default heads, next to fav, reply, quote, retweet, dwelled, not_dwelled, vqv, photo_expand, click, profile_click, share, open_link and video_open. With no bookmark term in the weighted sum, that prediction…
- (2 more points in the note)

### 2026-12-10: Dec 9 and 10: posts that repeat a post or its media are dropped; suggestive filter off
Read on 10 Dec 2026 at commits b69f594d (9 Dec) and 26cc4357 (10 Dec, the newest). Each point names its file. The trained model and the values X runs with in production are not all published, so this says what the code does, not how a post will do.
- Duplicates are now dropped (26cc4357). ContentDedupEnabled in vm-ranker/params.rs went from false to true, and VMRankerSendContentDedupInputs in home-mixer/params/param.rs went from false to true. ContentDedupUseMd5 stays true.
- What the dedup does (vm-ranker/scoring/content_dedup.rs). Within one ranking request it walks the candidates from the highest score down. A candidate is dropped, its score set to none so it is not served, when a higher-scored candidate already kept has the same original post (a repost and the post it reposts), the sam…
- The suggestive-content filter is off again (b69f594d). EnableNonNsfwConsumerSoftNsfwFilter in home-mixer/params/param.rs went from true back to false, one day after it was switched on at c0101e4d.
- (4 more points in the note)

### 2026-12-08: Reading time runs to 120 seconds; text length is a model input; weights are not counts
Read on 8 Dec 2026 at commit c0101e4d (no newer release). These are parts of the published code this page had not covered. Each point names its file. The trained model and the production settings are not published, so this is what the code scores, not how a post will do.
- How to read the weights. A comment in the file says each weight multiplies the predicted probability of an action (or a continuous value such as watch time), and that "the weights do not multiply raw engagement counts". It calls reading the ratios as count equivalences a common misinterpretation (its example of an inc…
- Reading time: which prediction is switched on, and its scale. Four reading-time (DWELL_TIME) heads are defined. "dwell-time-cread", for every surface except the gallery page, has a scale of 120 seconds and a loss weight of 0.1 in the first settings block (0.1 in one of the two other blocks, 0.0 in the other). "dwell-t…
- The text's length and line breaks are given to the model. For each candidate, and again for the post it quotes, home-mixer builds content features: has_video, max_video_duration_ms, media_count, weighted_text_len (length by X's weighted character rules, an outside link counting 23) and newline_count. The scoring code…
- (4 more points in the note)

### 2026-12-08: Dec 8: suggestive-content filter switched on; a critic rerank stage added, off
One release, c0101e4d (2026-12-08 04:09 UTC), 183 files. Both settings files were synced again from production (last sync 2026-12-07T16:00:33Z). No action weight changed in either file.
- Switched on: EnableNonNsfwConsumerSoftNsfwFilter (rust_home_mixer_enable_non_nsfw_consumer_soft_nsfw_filter) went from false to true in home-mixer/params/param.rs.
- What that filter does, as written in home-mixer/filters/non_nsfw_consumer_soft_nsfw_filter.rs: on a For You request that is not a topic request, for a viewer whose NSFW consumption level is not SOME_CONSUMER or HEAVY_CONSUMER, it drops every candidate that is out of network and carries the SOFT_NSFW label. Posts from…
- The label report gained an entry for SOFT_NSFW (under-the-hood/strato/lib/underTheHoodLabels.strato). X's own words: about, "Post detected by automated systems as one that may contain sexually suggestive content."; effect, "Post hidden from recommendations to non-followers for new accounts with limited activity." That…
- (5 more points in the note)

Older notes, by title:
- 2026-12-05: User debias: one shift per viewer and head, the same for every post
- 2026-12-05: Video ranking: device mute state, immersive counts, duration gates, vertical carousel
- 2026-12-05: Ranker settings file now mirrors live config defaults, showing five active features
- 2026-12-05: How SimClusters matches posts, OON repost/reply drops, and shadow-tested engager lists
- 2026-12-05: Cold-start Thompson sampling, author-repeat decay and fair-share trimming
- 2026-12-05: Dwell buckets and author-level counts are sent to the ranker
- 2026-12-05: How non-follower pools, Popular Posts and similarity reranking work
- 2026-12-04: The "bait" labels now take effect in the ranker's code
- 2026-12-04: Also in the December 4 release
- 2026-12-03: Two post labels the label report does not describe
- 2026-12-03: What the published rules can put on a whole account
- 2026-12-03: Pasting: one flag, and the code uses it for replies
- 2026-12-03: No input for how long an author is on the app
- 2026-12-03: The releases of December 2 and 3

The full notes with their sources, every setting and its history: https://0mis.github.io/algo-watch/

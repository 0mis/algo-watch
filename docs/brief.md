# Algo Watch brief

What the ranking code X publishes at github.com/xai-org/x-algorithm says right now. A script made this page from that code and from notes that each name their source file. It is something to read and check, not a set of instructions.

Newest release read: 7e15606a (2026-12-23 01:34 UTC). Settings last synced from X's production: 2026-12-22 16:00 UTC. Releases read since 2026-08-13: 81.

## What each action is worth in the ranker (vm-ranker/params.rs)

The number is the weight in X's code. In brackets, the same weight divided by the weight of a like (one like is 0.708). Each weight multiplies a predicted chance, not a count, so the bracket compares weights; it does not mean that many likes cancel one such action (X's code says so in xai-value-model/scoring.rs). A minus pushes a post down. A weight of 0 is written in the code and does nothing today.

- Copy link: 20.0 (28.25 likes). ShareViaCopyLinkWeight
- Reply between mutuals (bonus): 15.0 (21.19 likes). BidirectionalFollowReplyWeightBoost
- Quote: 7.0 (9.89 likes). QuoteWeight
- Reply: 5.0 (7.06 likes). ReplyWeight
- Share by DM: 5.0 (7.06 likes). ShareViaDmWeight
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
- Mute: -58.8 (-83.05 likes). MuteAuthorWeight
- "Not interested": -61.8 (-87.29 likes). NotInterestedWeight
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

### 2026-12-23 01:34 UTC, commit 7e15606a
- ShadowTrafficPhoenixClusterRates: changed from vec![ "Experiment12Fou:0.3".to_string(), "Experiment18Fou:0… to vec![ "Experiment12Fou:0.3".to_string(), "Experiment18Fou:0… (home-mixer/params/param.rs)
- ShadowTrafficPhoenixClusterAggregationTypes: changed from vec!["Experiment16Fou:DENSE_WITH_LONG_DWELL_HOME_EXCURSION"… to vec![ "Experiment16Fou:DENSE_WITH_LONG_DWELL_HOME_EXCURSION… (home-mixer/params/param.rs)
- VMRankerPropagateQuotedPromotesShares: added at false (home-mixer/params/param.rs)
- NewUserMinEngagementFilterMaxScoringSeqLength: added at 0 (home-mixer/params/param.rs)
- AdsUserStateKeepPct: changed from vec![] to vec![100, 100, 100, 100, 100, 100, 86, 86] (home-mixer/params/param.rs)
- AdsUserStateSpacing: changed from vec![] to vec![0, 0, 0, 0, 0, 0, 3, 3] (home-mixer/params/param.rs)
- AdsUserStateFirstAdAfterPosts: changed from vec![] to vec![0, 5, 5, 5, 5, 5, 0, 0] (home-mixer/params/param.rs)
- ServedPostHeadOutputsSlots: added at vec![] (home-mixer/params/param.rs)
- ServedPostHeadOutputsWindowSeconds: added at 86400 (home-mixer/params/param.rs)
- ServedPostHeadOutputsMaxPages: added at 300 (home-mixer/params/param.rs)
- and 10 more in this release

### 2026-12-18 05:32 UTC, commit 706805eb
- ShadowTrafficPhoenixClusterRates: changed from vec![ "Experiment12Fou:0.3".to_string(), "Experiment18Fou:0… to vec![ "Experiment12Fou:0.3".to_string(), "Experiment18Fou:0… (home-mixer/params/param.rs)
- PostUnexploredWeight: changed from 0.015 to 0.02 (home-mixer/params/param.rs)
- VideoCarouselExcludedSafetyLabels: added at vec![] (home-mixer/params/param.rs)
- CrossAccountSeenInNetworkExemption: added at "none" (home-mixer/params/param.rs)
- PostUnexploredWeight: changed from 0.015 to 0.02 (vm-ranker/params.rs)

### 2026-12-17 18:05 UTC, commit 309040d8
- EnablePostHeadsSupplementaryFrame: added at false (home-mixer/params/param.rs)
- SimclustersMaxResults: added at 800 (home-mixer/params/param.rs)
- TeacherActionIndices: changed from vec![1, 4, 5, 6, 11, 12, 13, 14, 16, 17, 21, 23, 25, 29, 30… to vec![1, 4, 5, 6, 11, 12, 13, 14, 16, 17, 21, 23, 25, 29, 30… (home-mixer/params/param.rs)
- TeacherContinuousIndices: added at vec![0, 1, 2, 3, 4] (home-mixer/params/param.rs)
- FutureTime5mWeight: changed from 0.0 to 0.000225 (vm-ranker/params.rs)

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

### 2026-12-18: Dec 17 and 18: X raises weights for predicted future time and underexplored posts
Read on 18 Dec 2026 at commits 309040d8 (17 Dec) and 706805eb (18 Dec, the newest). The published ranking defaults were last copied from production on 17 Dec 2026 at 16:00 UTC. Two ranking weights increased. X also extended video quality checks to reused media and added five reasons for spam labels. The published code does not reveal every experiment setting or the trained model's weights.
- A five-minute prediction gains weight (309040d8). FutureTime5mWeight in vm-ranker/params.rs went from 0.0 to 0.000225.
- The prediction can raise or lower a score (706805eb). In home-mixer/scorers/phoenix_scorer.rs, home_future_time_5m_secs multiplies prediction number 4 by 300.0. In xai-value-model/scoring.rs, the ranker subtracts the average of the available finite predictions before applying the weight. A prediction 60 seconds above…
- What the five minutes measure remains unclear (706805eb). In phoenix/crates/serving/xai-recsys-proto/proto/recsys.proto, prediction number 4 is still named BRIDGE_PROBABILITY. In home-mixer/side_effects/teacher_score_side_effect.rs, that name maps to home_future_time_5m_secs. These files do not establish that the pred…
- (20 more points in the note)

### 2026-12-16: Dec 16: X adds video quality flags, Search filters and a five-minute prediction
Read on 16 Dec 2026 at commit 716b6831. The published ranking defaults were last copied from production on 15 Dec 2026 at 16:00 UTC. No existing engagement weight changed. The trained model and individual experiment settings are not fully published.
- Three video quality flags now reach the ranker (716b6831). home-mixer/scorers/vm_ranker_engagement_labels.rs reads VIDEO_HAS_THIRD_PARTY_WATERMARK, VIDEO_STATIC_OR_NEAR_STATIC and VIDEO_NOT_HIGH_RES. home-mixer/scorers/vm_ranker_debias_payload.rs sends each flag separately.
- The video flags stay with cached posts (716b6831). home-mixer/scorers/vm_ranker.rs combines newly retrieved flags with existing ones. No score deduction for these three flags was found in vm-ranker/scoring/value_model.rs or xai-value-model/scoring.rs.
- A five-minute prediction gets a ranking weight of zero (716b6831). FutureTime5mWeight was added at 0.0 in vm-ranker/params.rs. The weighted sum in xai-value-model/scoring.rs grows from 30 to 31 terms. The new term compares each prediction with the average across the posts being ranked. vm-ranker/scoring/value_model.rs…
- (16 more points in the note)

### 2026-12-15: Dec 15: Quotes and “Not interested” carry more weight, and a video score turns on
Read on 15 Dec 2026 at commit 613091db. The published ranking defaults were last copied from production on 14 Dec 2026 at 16:00 UTC. The trained model and individual experiment settings are not fully published.
- Predicted quotes carry 40% more weight (613091db). QuoteWeight went from 5.0 to 7.0 in vm-ranker/params.rs and home-mixer/params/param.rs. ReplyWeight stays at 5.0. In xai-value-model/scoring.rs, the quote weight multiplies the predicted chance that the viewer quotes the post.
- A video prediction now contributes to the score (613091db). PostVideoWeight went from 0.0 to 25.0 in vm-ranker/params.rs and home-mixer/params/param.rs. In xai-value-model/scoring.rs, it multiplies post_video_score. A missing prediction contributes 0.0.
- What the video prediction measures (613091db). In home-mixer/side_effects/teacher_score_side_effect.rs, post_video_score corresponds to ServerTweetPostVideo. In phoenix/xrex/data/recsys/constants.py, that action is called IsPostedVideo. Opening a video and watching a qualifying video view are separate actions. The fil…
- (12 more points in the note)

### 2026-12-11: Dec 11: option to rescore cached posts on refresh (off); media ownership fields added
Read on 11 Dec 2026 at commit 0045f531 (11 Dec, the newest). Each point names its file. The trained model and the values X runs with in production are not all published, so this says what the code does, not how a post will do.
- Option to rescore cached posts on refresh, off by default (0045f531). In home-mixer/params/param.rs, RescoreCachedPostsOnExplicitRefresh (rust_home_mixer_rescore_cached_posts_on_explicit_refresh) was added at false (not present before). The value X runs with in production is not published. When enabled on a pull-to-re…
- Media ownership fields added to Grox data loaders (0045f531). In grox/core/data_loaders/data_types.py and grox/core/data_loaders/post_mapper.py, Image and Video records now carry an optional ownershipInfo field with a userId and a tweetId. No ranking, filtering, or labelling rule in this commit reads ownershipInfo. Wh…

Older notes, by title:
- 2026-12-10: Saves are predicted but carry no weight in the ranker's score
- 2026-12-10: Dec 9 and 10: posts that repeat a post or its media are dropped; suggestive filter off
- 2026-12-08: Reading time runs to 120 seconds; text length is a model input; weights are not counts
- 2026-12-08: Dec 8: suggestive-content filter switched on; a critic rerank stage added, off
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

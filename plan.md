Complete this project just the way as the stich project, 10530461840581118085,  
and complete it according to the rules and conventions of this project

If any backend path or new routes is needed then generate them too,
Never break the frontend rules especially the 0js untill needed, and only small island can be use client

and remember the rule, never make a huge monolith in a single file, every page must be made of reusable small components, with single responsibility pattern, (for new components, remaining components can remain as is)

### what we need ?

1. the frontend dashboard, fully server component, no client side js, showing the stats of the platforms, in /admin page.
2. and we need a dedicated page for the update(ownership transfer) approvals, where the approvals is listed, (all in full server side, expect those approve and reject buttons) the list has the view icon (taking to dedicated page for details)

we can only approve from details page the list page shows just view icon (with Link tag no js here too)

For the admin side we need a entirely different layout, we cant use `Applayout` there at all, the admin side of ui should have a sidebar (all with just css) with routes list, and the main view, (in mobile it becomes a drawer, that too with css and less JS) there is no nav bar in the admin side, just sidebar

The admin then need to approve those items viewing the proof attached, then the buyer needs to also approve it,

## Backend changes

Backend may also need change to support and presist these data which should also be implemented,
for the backend use the backend conventions and rules,

put needed routes and also implement in the frontend service layer

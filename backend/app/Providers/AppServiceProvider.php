<?php

namespace App\Providers;

use App\Models\Permission;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        foreach (array_keys(Permission::OPTIONS) as $permission) {
            Gate::define($permission, fn (User $user) => $user->hasAccess($permission));
        }

        Gate::define('manage-users', fn (User $user) => $user->isMainAdmin());
        Gate::define('service-catalog', fn (User $user) => $user->hasAccess('services', 'customers'));
        Gate::define('place-call', fn (User $user) => $user->hasAccess('dashboard', 'customers'));
    }
}
